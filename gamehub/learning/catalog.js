export const catalog = [];
export function register(id, title, desc, lessons, play, room = "arcade") {
  catalog.push({
    id,
    title,
    desc,
    lessons,
    play,
    room,
    href: "#" + id,
    genre: ["learning", room],
    platform: ["desktop", "mobile"],
  });
}
