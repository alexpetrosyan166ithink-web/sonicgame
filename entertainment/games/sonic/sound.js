// Generate the score and effects locally after the player's first interaction.
let context, master, enabled = false;
let lastBeat = -1;
const notes = {
    start:[392,494,587,784], ring:[988,1319], bonus:[659,784,988], clear:[523,659,784,1046],
    spin:[247,330,440], jump:[392,659], shoot:[740,392], hit:[196,123,82], burst:[220,165]
};
const tune = [64,67,71,0,69,67,62,0,60,64,67,0,62,0,59,0,57,60,64,69,67,0,64,0,62,65,69,0,67,64,62,0];

function note(hz, offset, volume, length) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + offset;
    osc.type = 'triangle';
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(volume,start+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start+length);
}

export const audio = {
    enable(on) {
        enabled = on;
        if (on && !context && window.AudioContext) {
            context = new AudioContext();
            master = context.createGain();
            master.connect(context.destination);
        }
        if (context) {
            master.gain.value = on ? .45 : 0;
            if (on && context.state === 'suspended') context.resume();
        }
    },
    play(type) {
        if (!enabled || !context) return;
        notes[type]?.forEach((hz,i) => note(hz,i*.066,.32,.178));
    },
    music(time) {
        if (!enabled || !context) return;
        const beat = Math.floor(time * 4.6);
        if (beat === lastBeat) return;
        lastBeat = beat;
        const pitch = tune[beat % tune.length];
        if (pitch) note(440 * 2 ** ((pitch-69)/12),0,.11,.31);
        if (beat % 4 === 0) note([131,98,87,98,110,131,87,98][beat/4 % 8],0,.18,.52);
    }
};
