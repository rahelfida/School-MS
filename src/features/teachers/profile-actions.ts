"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/components/shared/action-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { getMyTeacherId } from "@/features/timetable/queries";

const profileSchema = z.object({
  phone: z.string().trim().max(30),
  address: z.string().trim().max(300),
  about: z.string().trim().max(1000),
});

export async function updateMyProfile(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("teacher");
  const teacherId = await getMyTeacherId();
  if (!teacherId) return { message: "Your teacher profile is not set up yet." };

  const input = profileSchema.safeParse(Object.fromEntries(form));
  if (!input.success) return { message: "Check the length of your details." };

  const supabase = await createClient();
  const { error } = await supabase.from("teachers").update(input.data).eq("id", teacherId);
  if (error) return { message: "Could not save. Try again." };

  revalidatePath("/my-profile");
  return { message: "Saved." };
}

// the browser can claim any file type, so check the file's first bytes
function imageType(b: Uint8Array) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: "image/png", ext: "png" };
  const riff = [0x52, 0x49, 0x46, 0x46].every((v, i) => b[i] === v);
  const webp = [0x57, 0x45, 0x42, 0x50].every((v, i) => b[8 + i] === v);
  return riff && webp ? { mime: "image/webp", ext: "webp" } : null;
}

export async function uploadAvatar(_: FormState, form: FormData): Promise<FormState> {
  await requireRole("teacher");
  const teacherId = await getMyTeacherId();
  if (!teacherId) return { message: "Your teacher profile is not set up yet." };

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { message: "Choose a picture first." };
  if (file.size > 2 * 1024 * 1024) return { message: "The picture must be under 2 MB." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { message: "Use a JPG, PNG or WebP picture." };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("teachers").select("avatar_path").eq("id", teacherId).single();

  // a new name each time, so the browser never shows an old picture
  const path = `${teacherId}/${crypto.randomUUID()}.${type.ext}`;
  const upload = await supabase.storage.from("avatars").upload(path, bytes, { contentType: type.mime });
  if (upload.error) return { message: "Could not upload the picture. Try again." };

  const { error } = await supabase.from("teachers").update({ avatar_path: path }).eq("id", teacherId);
  if (error) {
    await supabase.storage.from("avatars").remove([path]);
    return { message: "Could not save the picture. Try again." };
  }
  if (current?.avatar_path) await supabase.storage.from("avatars").remove([current.avatar_path]);

  revalidatePath("/my-profile");
  return { message: "" };
}

export async function removeAvatar(_: FormState): Promise<FormState> {
  await requireRole("teacher");
  const teacherId = await getMyTeacherId();
  if (!teacherId) return { message: "Your teacher profile is not set up yet." };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("teachers").select("avatar_path").eq("id", teacherId).single();
  const { error } = await supabase.from("teachers").update({ avatar_path: null }).eq("id", teacherId);
  if (error) return { message: "Could not remove the picture." };
  if (current?.avatar_path) await supabase.storage.from("avatars").remove([current.avatar_path]);

  revalidatePath("/my-profile");
  return { message: "" };
}