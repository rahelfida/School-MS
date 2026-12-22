import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/features/dashboard/widgets";
import { removeAvatar, updateMyProfile, uploadAvatar } from "@/features/teachers/profile-actions";
import { SaveForm } from "@/features/students/save-form";
import { requireRole } from "@/lib/auth/require-role";
import { createClient } from "@/lib/supabase/server";
import { ProfileLists } from "@/features/teachers/profile-lists";

type Teacher = {
  id: string; employee_no: string; joined_on: string;
  phone: string; address: string; about: string; avatar_path: string | null;
};
const field = "space-y-1 text-sm font-semibold md:col-span-2";
const box = "block w-full rounded-md border bg-card px-3 py-2 text-sm font-normal";

export default async function MyProfilePage() {
  const me = await requireRole("teacher");
  const supabase = await createClient();

  // RLS returns only the signed-in teacher's own record
  const { data } = await supabase.from("teachers")
    .select("id, employee_no, joined_on, phone, address, about, avatar_path").maybeSingle();
  const t = data as Teacher | null;
  if (!t) return <p>Your teacher profile is not set up yet. Ask the admin.</p>;

  const [education, experience] = await Promise.all([
  supabase.from("teacher_education")
    .select("id, degree, institution, year_completed").order("year_completed", { ascending: false }),
  supabase.from("teacher_experience")
    .select("id, organization, position, start_year, end_year").order("start_year", { ascending: false }),
]);
if (education.error || experience.error) return <p role="alert">Could not load your profile.</p>;

  const { data: signed } = t.avatar_path
    ? await supabase.storage.from("avatars").createSignedUrl(t.avatar_path, 3600)
    : { data: null };
  const initials = me.full_name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="max-w-3xl space-y-5">
      <section className="flex items-center gap-5 rounded-2xl bg-card p-6 shadow-sm">
        {signed?.signedUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={signed.signedUrl} alt="Your profile picture" className="size-24 rounded-full object-cover" />
        ) : (
          <span className="flex size-24 items-center justify-center rounded-full bg-accent text-3xl font-extrabold text-accent-foreground">
            {initials}
          </span>
        )}
        <div>
          <h1 className="text-2xl font-extrabold">{me.full_name}</h1>
          <p className="text-sm text-muted-foreground">
            Employee no. {t.employee_no}. Joined {t.joined_on}
          </p>
        </div>
      </section>

      <Panel title="Profile picture">
        <ActionForm action={uploadAvatar} className="flex flex-wrap items-center gap-3">
          <input type="file" name="file" accept="image/jpeg,image/png,image/webp" aria-label="Picture" required
            className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:py-2 file:font-semibold file:text-accent-foreground" />
          <Button type="submit">Upload</Button>
        </ActionForm>
        <p className="mt-2 text-xs text-muted-foreground">JPG, PNG or WebP, up to 2 MB.</p>
        {t.avatar_path && (
          <div className="mt-3">
            <ActionForm action={removeAvatar} confirmText="Remove your picture?">
              <Button type="submit" variant="ghost" size="sm">Remove picture</Button>
            </ActionForm>
          </div>
        )}
      </Panel>

      <Panel title="Contact and about">
        <SaveForm action={updateMyProfile} canEdit>
          <label className={field}>Contact number
            <Input name="phone" type="tel" defaultValue={t.phone} maxLength={30} />
          </label>
          <label className={field}>Address
            <textarea name="address" defaultValue={t.address} maxLength={300} rows={2} className={box} />
          </label>
          <label className={field}>About me
            <textarea name="about" defaultValue={t.about} maxLength={1000} rows={4} className={box} />
          </label>
        </SaveForm>
      </Panel>
      <ProfileLists education={education.data} experience={experience.data} />
    </div>
  );
}