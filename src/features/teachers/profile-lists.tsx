import { ActionForm, type FormState } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/features/dashboard/widgets";
import { deleteEntry, saveEducation, saveExperience } from "./history-actions";

type Edu = { id: string; degree: string; institution: string; year_completed: number };
type Exp = { id: string; organization: string; position: string; start_year: number; end_year: number | null };
type Action = (state: FormState, form: FormData) => Promise<FormState>;

function EducationFields({ e }: { e?: Edu }) {
  return (
    <>
      <Input name="degree" placeholder="Degree" aria-label="Degree" defaultValue={e?.degree} required />
      <Input name="institution" placeholder="Institution" aria-label="Institution" defaultValue={e?.institution} required />
      <Input name="year_completed" type="number" placeholder="Year" aria-label="Year completed" defaultValue={e?.year_completed} required />
    </>
  );
}

function ExperienceFields({ e }: { e?: Exp }) {
  return (
    <>
      <Input name="organization" placeholder="School or company" aria-label="Organization" defaultValue={e?.organization} required />
      <Input name="position" placeholder="Position" aria-label="Position" defaultValue={e?.position} required />
      <Input name="start_year" type="number" placeholder="From year" aria-label="Start year" defaultValue={e?.start_year} required />
      <Input name="end_year" type="number" placeholder="To (blank = present)" aria-label="End year" defaultValue={e?.end_year ?? ""} />
    </>
  );
}

function Entry({ title, subtitle, table, id, action, children }: {
  title: string; subtitle: string; table: string; id: string; action: Action; children: React.ReactNode;
}) {
  return (
    <li className="rounded-xl bg-muted/50 p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <ActionForm action={deleteEntry} confirmText="Delete this entry?">
          <input type="hidden" name="table" value={table} />
          <input type="hidden" name="id" value={id} />
          <Button type="submit" variant="ghost" size="sm">Delete</Button>
        </ActionForm>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm underline">Edit</summary>
        <ActionForm key={title + subtitle} action={action} className="mt-2 grid gap-2 md:grid-cols-5">
          <input type="hidden" name="id" value={id} />
          {children}
          <Button type="submit" variant="outline">Save</Button>
        </ActionForm>
      </details>
    </li>
  );
}

export function ProfileLists({ education, experience }: { education: Edu[]; experience: Exp[] }) {
  return (
    <>
      <Panel title="Education">
        {education.length === 0 && <p className="mb-3 text-sm text-muted-foreground">No education added yet.</p>}
        <ul className="mb-4 space-y-2">
          {education.map((e) => (
            <Entry key={e.id} id={e.id} table="teacher_education" action={saveEducation}
              title={e.degree} subtitle={`${e.institution}, ${e.year_completed}`}>
              <EducationFields e={e} />
            </Entry>
          ))}
        </ul>
        <ActionForm action={saveEducation} className="grid gap-2 md:grid-cols-4">
          <EducationFields />
          <Button type="submit">Add education</Button>
        </ActionForm>
      </Panel>

      <Panel title="Experience">
        {experience.length === 0 && <p className="mb-3 text-sm text-muted-foreground">No experience added yet.</p>}
        <ul className="mb-4 space-y-2">
          {experience.map((e) => (
            <Entry key={e.id} id={e.id} table="teacher_experience" action={saveExperience}
              title={`${e.position}, ${e.organization}`} subtitle={`${e.start_year} to ${e.end_year ?? "present"}`}>
              <ExperienceFields e={e} />
            </Entry>
          ))}
        </ul>
        <ActionForm action={saveExperience} className="grid gap-2 md:grid-cols-5">
          <ExperienceFields />
          <Button type="submit">Add experience</Button>
        </ActionForm>
      </Panel>
    </>
  );
}