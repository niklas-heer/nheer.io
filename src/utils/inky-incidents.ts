// Each incident has two defensible decisions. Inky makes both of them worse.
const incidents = [
  {
    setup: "I ended the all-hands call with ‘love you’. Nobody’s hung up. Help.",
    choices: [
      ["Hang up", "I missed the button and blew a kiss. The CEO caught it."],
      ["Wait", "Somebody said it back. Now we’re going round the room."],
    ],
  },
  {
    setup: "The new hire thinks I’m a real employee. He’s asked where to get a laptop.",
    choices: [
      ["Send him to IT", "He’s back. IT says I have to approve it. How long have I been a manager?"],
      ["Lend him yours", "He’s just asked if the bubbles coming out of the keyboard are normal. They are on mine."],
    ],
  },
  {
    setup: "I found a file called ‘final_final_USE_THIS_ONE’. It’s empty.",
    choices: [
      ["Restore it", "I found the original. It’s a screenshot of the folder where the file used to be."],
      ["Ask the author", "She says it’s the list of things we agreed on. Sorry, it’s up to date."],
    ],
  },
  {
    setup: "My webcam’s on. I’m halfway through squeezing into a mug.",
    choices: [
      ["Keep going", "I’m in. Someone’s just asked if I can do the same thing with the budget."],
      ["Back out", "The handle’s caught on an arm. I have to give the rest of the presentation as a teapot."],
    ],
  },
  {
    setup: "The printer’s been spitting out a photo of my face every six seconds.",
    choices: [
      ["Pull the plug", "That was the aquarium light. Now it’s printing little black squares."],
      ["Check the queue", "It’s a photo booth. I thought I was in one of those little meeting pods. I owe it €86."],
    ],
  },
  {
    setup: "Two people are typing in the same spreadsheet. Both cursors say ‘Anonymous Octopus’.",
    choices: [
      ["Wave", "Oh. That’s my other arm. We’ve been politely giving each other room since Tuesday."],
      ["Leave a note", "They replied ‘Dad?’ Give me a minute."],
    ],
  },
  {
    setup: "I told the recruiter I was fluent in Python. There’s a snake in the interview room.",
    choices: [
      ["Say hello", "I hissed. She hissed back. We’ve agreed on a start date but I’m unclear about the salary."],
      ["Play dead", "She’s doing it too. I think this is the technical part."],
    ],
  },
  {
    setup: "The team wants a group photo. I’ve been told to put an arm around everybody.",
    choices: [
      ["Go wide", "We got everyone in. The photographer’s in it too. Could you press the button?"],
      ["Use the timer", "We took eight. In every single one I’m pointing at a different person who isn’t looking at the camera."],
    ],
  },
] as const;

export function createIncidents() {
  let index = 0;
  let ending: 0 | 1 | undefined;
  let solved = 0;
  const total = incidents.length;

  function view() {
    const incident = incidents[index];
    const choosing = ending === undefined;
    return {
      text: ending === undefined ? incident.setup : incident.choices[ending][1],
      buttons: choosing ? incident.choices.map(([label]) => label) : ["Rewind", "Next →"],
      solved,
      total,
      crowned: solved === total,
    };
  }

  return {
    view,
    press(button: 0 | 1) {
      if (ending === undefined) {
        ending = button;
        // The only way forward is to choose an ending. Rewinds don't count twice.
        solved = Math.max(solved, index + 1);
      } else {
        if (button === 1) index = (index + 1) % total;
        ending = undefined;
      }
      return view();
    },
  };
}

export const game = createIncidents();
