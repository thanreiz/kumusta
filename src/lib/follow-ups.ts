// What Kumusta says after a tap: a kind word first, then room to tell more. Never a quiz.
// Fixed text, written to get past "okay lang" without steering:
// no advice, no condition named, and never "who", because that would invite names.
import { isDay } from "./events";
import type { Tap } from "./state";

export type Answer = { line: string; more: string };
export type FollowUp = { opening: string; answers: Answer[] };

const say = (opening: string, ...answers: [line: string, more: string][]): FollowUp => ({ opening, answers: answers.map(([line, more]) => ({ line, more })) });

const meal: Record<Tap, FollowUp> = {
  good: say(
    "I'm glad. Tell me what made it good.",
    ["The food was really good.", "What did you have?"],
    ["I had good company.", "What did you laugh or talk about?"],
    ["I finally got to rest.", "What had the day been like before that?"],
  ),
  okay: say(
    "Some meals are just meals. Tell me how it went.",
    ["I ate, but I wasn't really hungry.", "Has it been like that on other days too?"],
    ["I was too tired to enjoy it.", "What took most of your energy today?"],
    ["I ate while thinking of other things.", "What was on your mind?"],
    ["Just okay.", "What would have made it a little better?"],
  ),
  hard: say(
    "I'm sorry it was hard. Tell me what it was like.",
    ["I could barely eat.", "When did you last enjoy a meal?"],
    ["Things felt tense at the table.", "What was happening?"],
    ["I just wanted to be somewhere else.", "Where would you rather have been?"],
  ),
};

const people: Record<Tap, FollowUp> = {
  good: say(
    "I'm glad you had that time. Tell me the best part.",
    ["I laughed a lot.", "What was so funny?"],
    ["I could just be myself.", "What makes that easy with them?"],
    ["I felt listened to.", "What did you get to say?"],
  ),
  okay: say(
    "Being around people can be a lot. Tell me how it felt.",
    ["I was there, but my mind was elsewhere.", "Where did your mind go?"],
    ["I smiled more than I felt like it.", "What were you really feeling?"],
    ["I was ready to go home early.", "What made you want to leave?"],
    ["Just okay.", "Which part would you do again?"],
  ),
  hard: say(
    "That sounds heavy. Tell me which part.",
    ["I felt alone even with people around.", "When did that feeling start?"],
    ["Something said there hurt.", "What was said, as much as you want to share?"],
    ["Pretending to be fine was tiring.", "What were you holding back?"],
  ),
};

const commute: Record<Tap, FollowUp> = {
  good: say(
    "I'm glad the trip was kind to you. Tell me what helped.",
    ["It was quick for once.", "What did you do with the extra time?"],
    ["I had music or something to listen to.", "What were you listening to?"],
    ["I had time to think.", "What did you think about?"],
  ),
  okay: say(
    "Trips leave room to think. Tell me what came up.",
    ["Work, the whole way.", "Which part of work keeps coming back?"],
    ["Nothing. I felt switched off.", "How long have you felt switched off?"],
    ["I just wanted to get there.", "What were you hoping for when you arrived?"],
    ["Just okay.", "How did you feel when you got there?"],
  ),
  hard: say(
    "Trips like that wear you down. Tell me what made it hard.",
    ["I was already tired before it started.", "How did you sleep last night?"],
    ["The crowd or traffic got to me.", "What did it feel like in your body?"],
    ["I was dreading where I was going.", "What were you dreading most?"],
  ),
};

const work: Record<Tap, FollowUp> = {
  good: say(
    "I'm glad it went well. Tell me what went right.",
    ["I got something done.", "What did you finish?"],
    ["My work was noticed.", "What did they notice?"],
    ["It was calmer than I expected.", "What had you been expecting?"],
  ),
  okay: say(
    "Getting through it takes energy. Tell me how it was.",
    ["I got through it, but I'm drained.", "Which part drained you most?"],
    ["I had a hard time focusing.", "What kept pulling you away?"],
    ["I kept quiet about something.", "What did you want to say?"],
    ["Just okay.", "What would have made it a better day at work?"],
  ),
  hard: say(
    "That's a lot to carry. Tell me what weighed on you.",
    ["There was too much to do.", "What is the biggest thing waiting for you?"],
    ["I felt I wasn't good enough.", "What happened just before you felt that?"],
    ["Someone was hard to deal with.", "What happened, without names?"],
  ),
};

const faith: Record<Tap, FollowUp> = {
  good: say(
    "I'm glad you had that. Tell me what stayed with you.",
    ["I felt at peace.", "How long did the peace last?"],
    ["Something said there spoke to me.", "What was it about?"],
    ["It was good to be there with others.", "What did being there together feel like?"],
  ),
  okay: say(
    "Some days you feel it, some days not. Tell me how it was.",
    ["I was there, but I didn't feel much.", "Was it different before?"],
    ["I kept thinking about my worries.", "Which worry was the loudest?"],
    ["I went because I had to.", "What would you have done instead?"],
    ["Just okay.", "What were you hoping to feel?"],
  ),
  hard: say(
    "It's okay if a lot came up. Tell me what it was.",
    ["I got emotional.", "What were you thinking of just then?"],
    ["I missed someone.", "What do you miss most about them?"],
    ["I felt out of place.", "What made you feel that way?"],
  ),
};

const day: Record<Tap, FollowUp> = {
  good: say(
    "I'm glad it was a good one. Tell me the best part.",
    ["A quiet moment to myself.", "What were you doing then?"],
    ["Time with people I like.", "What did you do together?"],
    ["I did something I'd been putting off.", "What was it, and how does it feel now?"],
  ),
  okay: say(
    "Okay can hold a lot. Tell me what's under it.",
    ["I'm tired, but I kept going.", "What has been tiring you lately?"],
    ["I'm not sure what I feel.", "What do you notice in your body right now?"],
    ["Something is bothering me a little.", "When did it start bothering you?"],
    ["Just okay.", "What was the best small thing in it?"],
  ),
  hard: say(
    "I'm sorry it was hard. Tell me what took the most out of you.",
    ["I barely slept.", "What was keeping you up?"],
    ["Everything felt like too much.", "What was the first thing that felt too much?"],
    ["I felt alone in it.", "What would have helped a little?"],
  ),
};

/** Every question and answer there is. */
export const every = [meal, people, commute, work, faith, day].flatMap((kind) => Object.values(kind));

// In this order: "Commute to work" is a commute and "Lunch with Bea" is about people.
const kinds: [RegExp, Record<Tap, FollowUp>][] = [
  [/commute/i, commute],
  [/mass|church/i, faith],
  [/ with |get-together|friends|family|party/i, people],
  [/dinner|lunch|breakfast|coffee/i, meal],
  [/standup|planning|presentation|overtime|report|meeting|\bwork\b/i, work],
];

export const followUp = (event: { id?: string; title: string }, tap: Tap): FollowUp =>
  ((event.id && isDay(event.id) ? undefined : kinds.find(([title]) => title.test(event.title))?.[1]) ?? day)[tap];
