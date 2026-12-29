// Edit this file to add releases or link downloads. Newest first.
// To publish a file: upload it (GitHub Releases for anything over 100 MB),
// then paste its URL into "url". An empty url shows as "Not yet available".
window.RELEASES = [
  {
    id: "album-11",
    title: "Album 11",
    kind: "Debut album",
    status: "Mastering / Pre-Release",
    summary: "Eleven journeys of acid, hypnotic low end, tuned frequencies and tribal ceremony. The debut from rich.i noir.",
    // A track is null (not announced), "Title", or
    // { title: "Title", src: "audio/album-11/01-title.mp3" } to play it on the site (MP3 only, keep WAV off the site).
    tracks: [null, null, null, null, null, null, null, null, null, null, null],
    cover: "assets/covers/album-11.webp", // empty draws placeholder art
    downloads: [
      { label: "Full album, MP3 (.zip)", url: "" },
      { label: "Full album, WAV (.zip)", url: "" },
      { label: "Electronic press kit (.zip)", url: "" }
    ]
  }
];

// Enquiry delivery: paste a form endpoint (for example https://formspree.io/f/xxxx)
// registered to a rich.i noir inbox. While empty, the form says it cannot send.
window.FORM_ENDPOINT = "https://formspree.io/f/mjyrlpzv";

// Sends the "we have your enquiry" email after Formspree accepts. Empty turns it off.
window.AUTOREPLY_ENDPOINT = "https://script.google.com/macros/s/AKfycbxFD5HAS6gDHOxGbxZZLmtjiq1ondVUFPluoNHvXLMx1U2mE7dOjW7dZGtujOAAbOtl/exec";
