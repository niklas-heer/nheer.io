// The still artwork stays underneath. Draw small details on its pixel grid.
type Brush = CanvasRenderingContext2D;
const grid = (position: number) => Math.round(position / 4) * 4;

function coffee(c: Brush, t: number, day: boolean) {
    // Restore the skyline, window rail and desk behind the painted wisp.
    c.fillStyle = day ? "#7985d5" : "#261957";
    c.fillRect(468, 528, 52, 62);
    c.fillStyle = day ? "#ffda96" : "#d37a60";
    c.fillRect(478, 534, 12, 14);
    c.fillRect(504, 534, 10, 14);
    c.fillStyle = day ? "#354073" : "#110e24";
    c.fillRect(462, 590, 62, 22);
    c.fillStyle = day ? "#ffdbb0" : "#392584";
    c.fillRect(462, 590, 62, 4);
    c.fillStyle = day ? "#5d73ba" : "#171330";
    c.fillRect(452, 612, 72, 58);

    // Heat carries each curl upwards, widening and dissipating at the tip.
    for (let h = 0; h < 164; h += 4) {
        const phase = h * 0.062 - t * 2.45;
        const x = grid(478 + h * 0.075 + Math.sin(phase) * Math.min(20, h / 3) + 5 * Math.sin(phase * 0.5));
        const width = grid(8 + 7 * (1 + Math.cos(phase)) + 6 * Math.sin(phase * 1.5));
        c.globalAlpha = Math.min(1, (164 - h) / 72) * (0.72 + 0.12 * Math.cos(phase));
        c.fillStyle = day ? "#fff2dd" : "#cd8cbf";
        c.fillRect(x - width / 2, 680 - h, width, 4);
        c.globalAlpha *= 0.45;
        c.fillStyle = day ? "#fff6ee" : "#fcabbf";
        c.fillRect(x - width / 2 - 4, 680 - h, 8, 4);
    }
    c.globalAlpha = 1;
}

// Clip the sky to the panes so passing birds and meteors disappear behind the frame.
function sky(c: Brush, t: number, day: boolean) {
    c.save();
    c.beginPath();
    c.rect(196, 0, 330, 250);
    c.rect(552, 0, 498, 250);
    c.rect(1076, 100, 100, 150);
    c.clip();
    if (day) {
        // Stagger the wing beats and fade into the haze beyond the last pane.
        const flock = (t + 1.4) % 18;
        if (flock < 10) {
            c.fillStyle = "#514580";
            for (const [dx, dy, beat] of [[0, 0, 1.1], [-52, 34, 1.3], [-95, 10, 1.05]]) {
                const x = grid(170 + flock * 112 + dx);
                const y = grid(212 - flock * 9 + dy + 8 * Math.sin(flock * 2 + beat));
                const wing = Math.sin(flock * beat * 6);
                c.globalAlpha = Math.min(1, Math.max(0, (1160 - x) / 144));
                c.fillRect(x - 4, y, 8, 5);
                for (const direction of [-1, 1]) {
                    c.fillRect(x + direction * 5 - 3, y - 3, 6, 6);
                    c.fillRect(x + direction * 10 - 4, y - 5 + grid(wing * 5), 8, 5);
                    c.fillRect(x + direction * 16 - 4, y - 6 + grid(wing * 9), 8, 4);
                }
            }
        }
    } else {
        for (const [x, y] of [[445, 41], [628, 108], [728, 92], [869, 228], [224, 46], [857, 16], [586, 157], [456, 150]]) {
            const shine = Math.max(0, Math.sin(t * 2.1 + x)) ** 6;
            const radius = 2 + grid(shine * 12);
            c.globalAlpha = shine;
            c.fillStyle = "#fff6d5";
            c.fillRect(x - radius, y - 2, radius * 2, 4);
            c.fillRect(x - 2, y - radius, 4, radius * 2);
        }
        const streak = (t + 10) % 12;
        if (streak < 1.4) {
            for (let i = 0; i < 21; i++) {
                const age = streak - i * 0.018;
                if (age < 0 || age > 1) continue;
                c.globalAlpha = Math.sin(Math.PI * age) * (1 - i / 21);
                c.fillStyle = i < 3 ? "#fff9db" : "#ffbcde";
                c.fillRect(grid(910 - 482 * age), grid(20 + 183 * age), 12, i < 2 ? 8 : 4);
            }
        }
    }
    c.restore();
}

function city(c: Brush, t: number) {
    for (const [x, y, delay] of [[613, 364, 2], [644, 388, 6], [578, 467, 11], [466, 439, 8], [1326, 534, 1], [1351, 567, 9]]) {
        const dark = (t + delay) % 14;
        if (dark < 4) {
            c.fillStyle = x > 1200 ? "#482460" : "#30206c";
            c.fillRect(x - 1, y - 1, 12, 15);
        }
    }
}

function cat(c: Brush, t: number, day: boolean, pet: boolean) {
    const blink = t % 8;
    if (!pet && !(blink > 1.5 && blink < 1.8) && !(blink > 6 && blink < 6.2)) return;
    for (const x of [1151, 1196]) {
        c.fillStyle = day ? "#1c192e" : "#110e22";
        c.fillRect(x - 8, 762, 16, 17);
        c.fillStyle = day ? "#ffcf63" : "#f69950";
        c.fillRect(x - 6, 772, 12, 3);
        if (pet) c.fillRect(x - 3, 769, 6, 3);
    }
}

// A visitor surfaces behind the lower edge of the CRT, waves, then dives.
function screen(c: Brush, t: number, day: boolean) {
    if (t % 1.5 > 0.95) {
        c.fillStyle = day ? "#2e2849" : "#221849";
        c.fillRect(836, 536, 54, 16);
    }

    const visit = t % 26 - 6;
    if (visit < 0 || visit > 5) return;
    const rise = Math.min(1, visit, 5 - visit);
    const y = 612 - grid(80 * Math.sin(rise * Math.PI / 2) + 3 * Math.sin(visit * 5));
    c.save();
    c.beginPath();
    c.rect(880, 480, 80, 132);
    c.clip();
    c.translate(896, y);
    c.scale(5, 5);

    c.fillStyle = "#b479ff";
    c.fillRect(3, 0, 5, 1);
    c.fillRect(2, 1, 7, 8);
    c.fillRect(1, 2, 9, 6);
    c.fillRect(0, 4, 11, 3);
    c.fillRect(3, 9, 1, 2);
    c.fillRect(1, 10, 2, 1);
    c.fillRect(5, 9, 1, 3);
    c.fillRect(7, 9, 1, 2);
    c.fillRect(8, 10, 2, 1);
    const wave = Math.round(Math.sin(visit * 8));
    c.fillRect(0, 8, 2, 1);
    c.fillRect(-1, 7, 1, 2);
    c.fillRect(-2 + wave, 6, 2 - wave, 1);
    c.fillStyle = "#ffb8df";
    c.fillRect(3, 1, 2, 1);
    c.fillRect(-2 + wave, 5, 1, 1);
    c.fillRect(5, 11, 1, 1);
    for (const x of [1, 6]) {
        if (visit < 2.4 || visit > 2.65) {
            c.fillStyle = "#fff4ff";
            c.fillRect(x, 4, 4, 3);
        }
        c.fillStyle = "#2c174e";
        c.fillRect(x + 1, 5, 2, 1);
    }
    c.restore();
}

export function drawDesk(c: Brush, t: number, day: boolean, pet: boolean) {
    c.clearRect(0, 0, 1536, 1024);
    sky(c, t, day);
    if (!day) city(c, t);
    coffee(c, t, day);
    cat(c, t, day, pet);
    screen(c, t, day);
}
