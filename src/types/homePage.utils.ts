export function extractRoomId(input: string) {
  const value = input.trim();
  if (!value) return "";

  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    const roomId = url.searchParams.get("room") ?? url.searchParams.get("roomId");
    if (roomId) return roomId.trim();

    const pathParts = url.pathname.split("/").filter(Boolean);
    const roomIndex = pathParts.lastIndexOf("room");
    if (roomIndex >= 0 && pathParts[roomIndex + 1]) {
      return decodeURIComponent(pathParts[roomIndex + 1]).trim();
    }

    if (value.includes("://") || value.includes("/")) {
      return pathParts.at(-1) ?? "";
    }
  } catch {
    return value;
  }

  return value;
}
