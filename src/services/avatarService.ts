import { getOwnedAvatarObjectPath } from "@/lib/avatarStorage";
import {
  MAX_AVATAR_SIZE_BYTES,
  prepareAvatarImage,
} from "@/lib/avatarImageUtils";
import { supabase } from "@/lib/supabase";

export type AvatarClient = {
  upload: (path: string, file: File) => Promise<{ error: unknown | null }>;
  getPublicUrl: (path: string) => string;
  saveProfileAvatar: (
    userId: string,
    avatarUrl: string,
  ) => Promise<{ error: unknown | null }>;
  remove: (path: string) => Promise<{ error: unknown | null }>;
};

const supabaseAvatarClient: AvatarClient = {
  upload: async (path, file) => {
    const { error } = await supabase.storage
      .from("avatars")
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
    return { error };
  },
  getPublicUrl: (path) =>
    supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl,
  saveProfileAvatar: async (userId, avatarUrl) => {
    const { error } = await supabase
      .from("profiles")
      .update({
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
    return { error };
  },
  remove: async (path) => {
    const { error } = await supabase.storage
      .from("avatars")
      .remove([path]);
    return { error };
  },
};

export const removeAvatarQuietly = async (
  avatarUrl: string,
  userId: string,
  client: AvatarClient = supabaseAvatarClient,
): Promise<void> => {
  const path = getOwnedAvatarObjectPath(avatarUrl, userId);
  if (!path) {
    return;
  }

  try {
    const { error } = await client.remove(path);
    if (error) {
      console.warn("Unable to remove the previous avatar.", error);
    }
  } catch (error) {
    console.warn("Unable to remove the previous avatar.", error);
  }
};

export const uploadAndSaveAvatar = async (
  file: File,
  userId: string,
  previousAvatarUrl: string,
  refreshProfile: () => Promise<void>,
  client: AvatarClient = supabaseAvatarClient,
  prepareFile: (file: File) => Promise<File> = prepareAvatarImage,
): Promise<string> => {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Format non accepté. Utilisez une image JPEG, PNG ou WebP.");
  }

  const preparedFile = await prepareFile(file);
  if (
    !["image/jpeg", "image/webp"].includes(preparedFile.type) ||
    preparedFile.size > MAX_AVATAR_SIZE_BYTES
  ) {
    throw new Error("Fichier trop lourd. Choisissez une image plus légère.");
  }

  const extension = preparedFile.type === "image/webp" ? "webp" : "jpg";
  const filePath = `${userId}/avatar-${Date.now()}.${extension}`;

  const { error: uploadError } = await client.upload(filePath, preparedFile);
  if (uploadError) {
    throw uploadError;
  }

  const publicUrl = client.getPublicUrl(filePath);
  const { error: profileError } = await client.saveProfileAvatar(userId, publicUrl);
  if (profileError) {
    try {
      const { error: cleanupError } = await client.remove(filePath);
      if (cleanupError) {
        console.warn("Unable to remove an unreferenced avatar upload.", cleanupError);
      }
    } catch (cleanupError) {
      console.warn("Unable to remove an unreferenced avatar upload.", cleanupError);
    }
    throw profileError;
  }

  await refreshProfile();

  const previousPath = getOwnedAvatarObjectPath(previousAvatarUrl, userId);
  if (previousPath && previousPath !== filePath) {
    try {
      const { error: deleteError } = await client.remove(previousPath);
      if (deleteError) {
        console.warn("Unable to remove the previous avatar.", deleteError);
      }
    } catch (deleteError) {
      console.warn("Unable to remove the previous avatar.", deleteError);
    }
  }

  return publicUrl;
};
