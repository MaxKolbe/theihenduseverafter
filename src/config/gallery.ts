/**
 * Gallery settings (setup.md §9.8). All event-specific links live here.
 *
 * Before and during the wedding, mode "guestdrop" shows the GuestDrop embed (uploads
 * and the shared gallery). After the wedding, once the photos are backed up, set mode
 * to "archive" and fill in archive.url (e.g. a Google Drive folder): the section then
 * shows a link to the archive instead, and the GuestDrop script is never loaded.
 */
export const galleryConfig: GalleryConfig = {
  mode: "guestdrop",
  guestDrop: {
    /** From GuestDrop. Do not change unless the event changes. */
    eventId: "cmxlsxndc000hli08yckkepq1",
    /** Official script. GuestDrop asks that this URL is not changed. */
    scriptUrl: "https://guestdrop.app/embed.js",
    /** Guest page, used as the fallback link if the embed can't load. */
    guestPageUrl: "https://guestdrop.app/u/cmxlsxndc000hli08yckkepq1",
  },
  archive: {
    url: "",
    linkText: "View all our wedding photos",
  },
};

type GalleryConfig = {
  mode: "guestdrop" | "archive";
  guestDrop: { eventId: string; scriptUrl: string; guestPageUrl: string };
  archive: { url: string; linkText: string };
};
