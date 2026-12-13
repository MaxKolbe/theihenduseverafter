export type StoryEntry = {
  /** Optional small heading, e.g. a chapter title or, for a Q&A, the question. */
  heading?: string;
  /** The paragraphs under it, in order. A "\n" inside a paragraph is a line break. */
  body: readonly string[];
};

/**
 * Our Story content (setup.md §9.2), shown in this order. Text supplied by the owner.
 * For a Q&A, add one entry per question (question → heading, answer → body).
 */
export const storyEntries: readonly StoryEntry[] = [
  {
    body: [
      "Some love stories begin with fireworks. Ours began with case files, deadlines and late nights at work in the office and in between, there were also some moments for refreshment in the office kitchenette.",
      "Chitom and Ihendu met as colleagues in the same law firm- Obra Legal. Between meetings and memos, Ihendu noticed something special about Chitom. It was more than her sharp mind. It was the way she carried herself, her warmth, and the way she lit up a room.",
      "He knew pretty quickly that she wasn't just another colleague. He was falling for her in ways that were not so obvious to him though. Yet noticeable by other staff and sometimes, interns who worked closely with them as team members on some cases.",
      "Chitom took a little more convincing. 😉 But Ihendu was patient, sincere, and remained a go-to-person. Slowly however, the coffee breaks got longer and the conversations got deeper.",
      "Somewhere along the way, colleagues became friends, and friends became something more.\nWhat then began as two people building their careers side by side became two people building a life together.",
      "They've learnt that love, like the law, takes commitment, good arguments now and then, patience and always finding common grounds.",
      "Ihendu remembers one clash over a case file: E/61, which the two of them were handling as a team. He gave Chitom an instruction and she did not take it well. She came to his desk, said her piece, and left. He stayed quiet.",
      "Later she came back, this time to apologise. That was the moment he saw her as his wife.",
      "To the glory of God and to our joy, we're ready to tie the knot. The clock cannot tick beyond 19:12:26 before we celebrate with you on this special day.",
    ],
  },
];
