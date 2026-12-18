# /// script
# dependencies = ["mido==1.3.3"]
# ///
"""Volta à praça. 32-bar stroll in G, 96 BPM, 80 seconds."""
from mido import Message, MetaMessage, MidiFile, bpm2tempo

chords = { # root, alternating bass and nylon guitar voicing
    'G': (43,38,54,59,64), 'Em':(40,35,55,59,62), 'Am':(45,40,55,60,64),
    'D':(38,45,54,60,64), 'E':(40,47,56,62,65), 'G7':(41,43,55,59,62),
    'C':(36,43,52,59,62), 'Cm':(36,43,51,57,62), 'Bm':(35,42,54,57,62),
    'B':(35,42,54,57,63)
}
changes = "G Em Am D G E Am D G G7 C Cm Bm E Am D C B Em D C Cm Bm E Am D G Em Am D G D".split()
# Eighth-note phrases, leaping to the sixth then falling in steps.
song = [
    [67,71,76,0,74,71], [0,67,69,71], [0,69,72,76,0,74,72], [69,0,66],
    [67,71,76,0,74,71,0,69], [68,0,71,0,74,0,77], [76,0,72,0,69], [0,0,0,0,0,66,69,74],
    [71,0,0,0,69,67], [0,67,71,74], [76,0,0,74,72,71], [75,0,0,72,69,67],
    [66,0,0,0,69,71,74], [77,0,74,0,71,0,68], [69,0,72,0,76], [74],
    [0,76,79,0,83,0,81,79], [78,0,0,75], [76,0,0,0,71,74,76], [69],
    [0,67,71,72,0,74,76], [75,0,72,0,69], [71,0,74,0,78,0,76], [77,0,0,76,74],
    [0,69,72,76,0,74,72], [69,0,66], [67,71,76,0,74,71], [0,67,69,71],
    [72,0,76,0,79], [78,0,76,0,74,72,69], [67], []
]
ppq = 480
end = 128*ppq
score = MidiFile(type=1, ticks_per_beat=ppq)
conductor = score.add_track('Volta a praca')
conductor.append(MetaMessage("set_tempo",tempo=bpm2tempo(96)))
conductor.append(MetaMessage("key_signature",key='G'))
conductor.append(MetaMessage("end_of_track",time=end))

def part(name,channel,program,volume,pan,notes):
    track = score.add_track(name)
    track.append(Message("program_change",channel=channel,program=program))
    for cc,value in ((7,volume),(10,pan)):
        track.append(Message("control_change",channel=channel,control=cc,value=value))
    events = []
    for start,length,key,velocity in notes:
        events.append((round(start*ppq),key,velocity))
        events.append((round((start+length)*ppq),key,0))
    previous=0
    for tick,key,vel in sorted(events):
        track.append(Message("note_on",channel=channel,note=key,velocity=vel,time=tick-previous))
        previous=tick
    track.append(MetaMessage("end_of_track",time=end-previous))

bass, violao, lead, flute, percussion = [], [], [], [], []
for bar, name in enumerate(changes):
    root, fifth, *chord = chords[name]
    t = bar * 4
    lift = (2, -4, 0, -6, 4, 0, 3, -7)[bar%8]
    bass.extend([(t, 1.34, root, 68+lift), (t+2, 1.4, fifth, 61+lift)])
    for beat, velocity in [(0,62),(1.52,67),(2.55,52),(3 if bar%2 else 3.51,56)]:
        for n, pitch in enumerate(chord):
            violao.append((t+beat+.014*n,.42 if beat else 1.14,pitch,velocity+lift+n))
    for i,pitch in enumerate(song[bar]):
        if pitch:
            length=next((j for j in range(i+1,len(song[bar])) if song[bar][j]),8)-i
            phrase=flute if 8<=bar<14 or 16<=bar<22 else lead
            phrase.append((t+i/2+.018,min(1.72,length*.5-.05),pitch,70+lift-5*(i%2)))
    if 4<=bar<30:
        for i in range(8):
            percussion.append((t+i/2+.009,.12,82,30+8*(i%2)+lift))
            if i in [3,6]:
                percussion.append((t+i/2,.13,37,37+lift))
part("Nylon melody", 0, 24, 106, 70, lead)
part("Violao", 1, 24, 85, 43, violao)
part("Upright bass", 2, 32, 80, 64, bass)
part("Flute", 3, 73, 76, 76, flute)
part("Shaker and rim", 9, 0, 68, 80, percussion)
score.save("scripts/seresta.mid")
