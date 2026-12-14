export type Hymn = {
  title: string;
  /** Each verse is a list of lines. Verses are numbered automatically. */
  verses: readonly (readonly string[])[];
  /** Printed in full after the first verse, then shown as "Refrain" after the others. */
  refrain?: readonly string[];
};

export type ServiceItem = {
  title: string;
  hymn?: Hymn;
  /** A compact numbered list under the title (e.g. the order of photography). */
  list?: readonly string[];
};

/** Order of service, in order (setup.md §9.4). Text supplied by the owner. */
export const orderOfService: readonly ServiceItem[] = [
  { title: "Opening Prayer" },
  { title: "Songs of Worship" },
  { title: "Bridal Entry" },
  {
    title: "First Hymn",
    hymn: {
      title: "God, Give Us Christian Homes",
      verses: [
        [
          "God, give us Christian homes!",
          "Homes where the Bible is loved and taught,",
          "Homes where the Master's will is sought,",
          "Homes crowned with beauty Your love has wrought;",
          "God, give us Christian homes;",
          "God, give us Christian homes!",
        ],
        [
          "God, give us Christian homes!",
          "Homes where the father is true and strong,",
          "Homes that are free from the blight of wrong,",
          "Homes that are joyous with love and song;",
          "God, give us Christian homes;",
          "God, give us Christian homes!",
        ],
        [
          "God, give us Christian homes!",
          "Homes where the mother, in caring quest,",
          "Strives to show others Your way is best,",
          "Homes where the Lord is an honored guest;",
          "God, give us Christian homes;",
          "God, give us Christian homes!",
        ],
        [
          "God, give us Christian homes!",
          "Homes where the children are led to know",
          "Christ in His beauty who loves them so,",
          "Homes where the altar fires burn and glow;",
          "God, give us Christian homes;",
          "God, give us Christian homes!",
        ],
      ],
    },
  },
  { title: "Sermon" },
  { title: "Vows, Joining & Blessing" },
  { title: "Signing of Marriage Certificate" },
  { title: "Announcement/Closing" },
  {
    title: "Recessional Hymn",
    hymn: {
      title: "To God Be the Glory",
      verses: [
        [
          "To God be the glory, great things He hath done,",
          "so loved He the world that He gave us His Son,",
          "who yielded His life an atonement for sin,",
          "and opened the life-gate that all may go in.",
        ],
        [
          "O perfect redemption, the purchase of blood,",
          "to ev'ry believer the promise of God;",
          "the vilest offender who truly believes,",
          "that moment from Jesus a pardon receives.",
        ],
        [
          "Great things He hath taught us, great things He hath done,",
          "and great our rejoicing through Jesus the Son;",
          "but purer, and higher, and greater will be",
          "our wonder, our transport, when Jesus we see.",
        ],
      ],
      refrain: [
        "Praise the Lord, praise the Lord,",
        "let the earth hear His voice!",
        "Praise the Lord, praise the Lord,",
        "let the people rejoice!",
        "O come to the Father through Jesus the Son,",
        "and give Him the glory, great things He hath done.",
      ],
    },
  },
  {
    title: "Order of Photography",
    list: [
      "Couple with PPA",
      "Couple with Lady Bela",
      "Couple with PPA & Lady Bela",
      "Couple alone",
      "Couple with bride's parents",
      "Couple with groom's parents",
      "Couple with both parents",
      "Couple with groom's siblings",
      "Couple with groom's family",
      "Couple with bride's siblings",
      "Couple with bride's family",
      "Couple with both siblings and families",
      "Couple with chief bridesmaid and best man",
      "Couple with bridesmaids and groomsmen",
      "Bride with Bridesmaids",
      "Groom with Groomsmen",
      "Couple with Obra Legal",
      "Couple with PMB Onyia & co.",
      "Couple with CCI ENUGU Follow-up",
      "Couple with CCI ENUGU Ambience",
      "Couple with CCI ENUGU leaders",
      "Couple with friends and well-wishers 1",
      "Couple with friends and well-wishers 2",
      "Couple with Grace & Laurels Attorneys",
    ],
  },
];
