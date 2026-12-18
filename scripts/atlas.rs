//! Convert the Curvelo handoff to metre-scale walkable streets and tiled proxy buildings.
use geo::{Area, Centroid, Euclidean, Length, LineString, MinimumRotatedRect, Polygon, Validation};
use rayon::prelude::*;
use serde_json::{Value, json};
use std::{collections::BTreeMap, env, fs, path::PathBuf};

fn local(p: &Value) -> [f64; 2] {
    [
        (p[0].as_f64().unwrap() + 44.43) * 105450.,
        (-18.755 - p[1].as_f64().unwrap()) * 110700.,
    ]
}
fn line(v: &Value) -> LineString {
    v.as_array().unwrap().iter().map(local).collect()
}
fn cm(n: f64) -> i32 {
    (n * 100.).round() as i32
}
fn coordinates(path: &LineString) -> Vec<[i32; 2]> {
    path.coords().map(|p| [cm(p.x), cm(p.y)]).collect()
}
fn main() {
    let args: Vec<_> = env::args_os().skip(1).map(PathBuf::from).collect();
    assert_eq!(args.len(), 2, "usage: atlas INPUT_ATLAS OUTPUT_DIR");
    let read = |file: &str| -> Value {
        serde_json::from_slice(&fs::read(args[0].join(file)).unwrap()).unwrap()
    };
    let write =
        |file: &str, value: Value| fs::write(args[1].join(file), value.to_string()).unwrap();
    fs::create_dir_all(&args[1]).unwrap();
    let g = read("ground.json");
    let terrain: Vec<Vec<_>> = g["heights"]
        .as_array()
        .unwrap()
        .iter()
        .map(|r| {
            r.as_array()
                .unwrap()
                .iter()
                .map(|h| cm(h.as_f64().unwrap() - 630.))
                .collect()
        })
        .collect();
    let mut streets = vec![];
    let mut parks = vec![];
    let mut plots = vec![];
    let mut tree_rows = vec![];
    let mut sites = vec![];
    let mut waterways = vec![];
    let mut tracks = vec![];
    // ways.geojson omits direction tags. Only use OSM ways whose complete
    // ordered node coordinates were matched to this handoff.
    let directions: Value = serde_json::from_str(include_str!("centro-directions.json")).unwrap();
    let mut directed = BTreeMap::new();
    for tag in ["oneway", "roundabout"] {
        for id in directions[tag].as_array().unwrap() {
            directed.insert(format!("w{id}"), tag);
        }
    }
    for f in read("ways.geojson")["features"].as_array().unwrap() {
        let p = &f["properties"];
        let shape = &f["geometry"];
        let coords = &shape["coordinates"];
        if p["natural"] == "tree_row" {
            // One row around a waterway is a closed way in the handoff.
            let row = if shape["type"] == "Polygon" {
                &coords[0]
            } else {
                coords
            };
            tree_rows.push(coordinates(&line(row)));
        }
        if p["waterway"].is_string() || p["railway"] == "rail" {
            let lines = if p["railway"] == "rail" {
                &mut tracks
            } else {
                &mut waterways
            };
            match shape["type"].as_str() {
                Some("LineString") => lines.push(coordinates(&line(coords))),
                Some("MultiLineString") => lines.extend(
                    coords
                        .as_array()
                        .unwrap()
                        .iter()
                        .map(|ls| coordinates(&line(ls))),
                ),
                _ => (),
            }
        }
        if shape["type"] == "Polygon"
            && p["name"].is_string()
            && (p["building"].is_string() || p["historic"].is_string())
        {
            sites.push(json!([p["id"], p["name"], coordinates(&line(&coords[0]))]));
        }
        if shape["type"] == "Polygon" && (p["leisure"] == "park" || p["natural"] == "water") {
            parks.push(json!([
                p["natural"] == "water",
                coordinates(&line(&coords[0]))
            ]));
        }
        // A park can contain both a paved plaza and smaller landscaped islands.
        // Keep their way IDs so individual features can be dressed at street level.
        if shape["type"] == "Polygon" {
            let kind = if p["landuse"] == "grass" {
                Some("grass")
            } else if p["natural"] == "wood" {
                Some("wood")
            } else {
                match p["leisure"].as_str() {
                    Some(
                        v @ ("pitch" | "stadium" | "swimming_pool" | "fitness_station"
                        | "playground"),
                    ) => Some(v),
                    _ => p["amenity"]
                        .as_str()
                        .filter(|v| matches!(*v, "fountain" | "parking")),
                }
            };
            if let Some(kind) = kind {
                let mut plot = json!([p["id"], kind, coordinates(&line(&coords[0]))]);
                if let Some(surface) = p["surface"].as_str() {
                    plot.as_array_mut().unwrap().push(json!(surface));
                }
                plots.push(plot);
            }
        }
        let Some(kind) = p["highway"].as_str() else {
            continue;
        };
        let width = match kind {
            "footway" | "path" | "steps" | "pedestrian" => 2,
            "service" | "track" => 4,
            "trunk" | "primary" => 10,
            "secondary" | "tertiary" => 8,
            _ => 6,
        };
        let name = match p["name"].as_str() {
            // Municipal heritage inventory EAU 27–28; join both spellings.
            Some("Rua Benjamin Cosntante") => Some("Rua Benjamin Constant"),
            other => other,
        };
        let mut add = |ls| {
            let mut road = json!([width, coordinates(&line(ls)), name, p["id"], p["surface"]]);
            if let Some(tag) = directed.remove(p["id"].as_str().unwrap()) {
                road.as_array_mut().unwrap().push(json!(tag));
            }
            streets.push(road)
        };
        match shape["type"].as_str() {
            Some("LineString") => add(coords),
            Some("MultiLineString") => coords.as_array().unwrap().iter().for_each(add),
            _ => (),
        }
    }
    assert!(directed.is_empty(), "Unmatched Centro ways: {directed:?}");
    let mut route = vec![];
    let mut length = 0.;
    for f in read("routes.geojson")["features"].as_array().unwrap() {
        if f["properties"]["route"] != "Centro" {
            continue;
        }
        let path = line(&f["geometry"]["coordinates"]);
        length += Euclidean.length(&path);
        route.extend(coordinates(&path));
    }
    assert!((length - 1484.).abs() < 14.84);
    println!("Centro: {length:.2} m, {} streets", streets.len());
    let landmarks = read("landmarks.geojson");
    let points: Vec<_> = landmarks["features"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| {
            let p = &f["properties"];
            let [x, z] = local(&f["geometry"]["coordinates"]);
            let name = match p["name"].as_str() {
                Some("Praça Central Do Brasil") => Some("Praça Central do Brasil"),
                other => other,
            };
            json!([name, [cm(x), cm(z)], p["arrival"]])
        })
        .collect();
    write(
        "streets.json",
        json!({"roads": streets,"route": route,"parks":parks,"plots":plots,"sites":sites,
               "waterways":waterways,"tracks":tracks,"points":points,"treeRows":tree_rows}),
    );
    // Oriented rectangles are both foundations and collision proxies. Keep one
    // centroid owner per 128 m cell. Meter precision is retained until export.
    let source = read("buildings.geojson");
    let buildings: Vec<_> = source["features"]
        .as_array()
        .unwrap()
        .par_iter()
        .enumerate()
        .filter_map(|(i, f)| {
            let poly = Polygon::new(line(&f["geometry"]["coordinates"][0]), vec![]);
            if !poly.is_valid() || poly.unsigned_area() < 11. {
                return None;
            }
            let rect = poly.minimum_rotated_rect()?;
            let centre = rect.centroid()?;
            let (x, z) = (centre.x(), centre.y());
            let (tx, tz) = ((x / 128.).floor() as i32, (z / 128.).floor() as i32);
            let p = &rect.exterior().0;
            let a = p[1] - p[0];
            let b = p[2] - p[1];
            let angle = a.y.atan2(a.x);
            let scale = (poly.unsigned_area() / rect.unsigned_area()).sqrt().min(1.) * 0.96;
            let w = a.x.hypot(a.y) * scale;
            let d = b.x.hypot(b.y) * scale;
            if w.min(d) < 1.7 || w.max(d) > 145. {
                return None;
            }
            let y = terrain[((z + 2200.) / 20.).round().clamp(0., 193.) as usize]
                [((x + 1680.) / 20.).round().clamp(0., 184.) as usize];
            // Retain the original outlines where a single rotated rectangle
            // would lose wings or courtyards. Store offsets from the same owner.
            let mut record = vec![
                cm(x),
                cm(z),
                cm(w),
                cm(d),
                (angle * 1000.).round() as i32,
                i as i32,
                y,
            ];
            let ring = poly.exterior();
            if ring.0.len() > 5 {
                for p in ring.coords().take(ring.0.len() - 1) {
                    record.extend([cm(p.x - x), cm(p.y - z)]);
                }
            }
            Some((format!("{tx}:{tz}"), record))
        })
        .collect();
    let mut cells: BTreeMap<_, Vec<_>> = BTreeMap::new();
    println!("{} proxy footprints", buildings.len());
    for (id, b) in buildings {
        cells.entry(id).or_default().push(b);
    }
    write("blocks.json", json!({"cells":cells,"terrain":terrain}));
}
