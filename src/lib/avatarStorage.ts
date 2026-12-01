const PUBLIC_AVATAR_PATH = "/storage/v1/object/public/avatars/";

export const getOwnedAvatarObjectPath = (
  avatarUrl: string,
  userId: string,
): string | null => {
  let pathname: string;

  try {
    pathname = new URL(avatarUrl).pathname;
  } catch {
    return null;
  }

  if (!pathname.startsWith(PUBLIC_AVATAR_PATH)) {
    return null;
  }

  let objectPath: string;
  try {
    objectPath = decodeURIComponent(pathname.slice(PUBLIC_AVATAR_PATH.length));
  } catch {
    return null;
  }

  return objectPath.startsWith(`${userId}/`) ? objectPath : null;
};
