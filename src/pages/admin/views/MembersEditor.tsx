import { Plus, Trash, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/atoms/Badge";
import { Button } from "@/components/ui/atoms/Button";
import { Heading } from "@/components/ui/atoms/Heading";
import { Input } from "@/components/ui/atoms/Input";
import { AdminTopBar } from "@/components/ui/molecules/AdminTopBar";
import nl from "@/locales/nl.json";

interface MembersEditorProps {
	data: SiteData;
	onChange: (data: SiteData) => void;
	onSave: () => void;
	isSyncing: boolean;
	onBack: () => void;
	unsaved?: boolean;
}

export function MembersEditor({
	data,
	onChange,
	onSave,
	isSyncing,
	onBack,
	unsaved,
}: MembersEditorProps) {
	const { t } = useTranslation();
	const [sections, setSections] = useState(data.members.sections);
	const [newNames, setNewNames] = useState<Record<number, string>>({});

	const commit = (next: MembersSection[]) => {
		setSections(next);
		onChange({ ...data, members: { ...data.members, sections: next } });
	};

	const updateKey = (i: number, v: string) =>
		commit(
			sections.map((s: MembersSection, j: number) =>
				j === i
					? // Keys may not contain spaces or Redis pattern characters.
						{ ...s, key: v.replace(/[:*?[\]\\]/g, "").replace(/\s/g, "_") }
					: s,
			),
		);
	const removeName = (si: number, ni: number) =>
		window.confirm(t("admin.confirm.name", { name: sections[si].names[ni] })) &&
		commit(
			sections.map((s: MembersSection, j: number) =>
				j === si
					? { ...s, names: s.names.filter((_: string, k: number) => k !== ni) }
					: s,
			),
		);
	const deleteSection = (i: number) =>
		window.confirm(t("admin.confirm.section")) &&
		commit(sections.filter((_: MembersSection, j: number) => j !== i));
	const addSection = () => commit([...sections, { key: "", names: [] }]);

	const addName = (si: number) => {
		const n = (newNames[si] || "").trim();
		// Names are stored as a set, so a duplicate would be dropped on save.
		if (!n || sections[si].names.includes(n)) return;
		commit(
			sections.map((s: MembersSection, j: number) =>
				j === si ? { ...s, names: [...s.names, n] } : s,
			),
		);
		setNewNames((p) => ({ ...p, [si]: "" }));
	};

	const total = sections.reduce(
		(a: number, s: MembersSection) => a + s.names.length,
		0,
	);

	return (
		<div className="mx-auto min-h-screen max-w-6xl px-6 py-20">
			<AdminTopBar
				title={t("admin.members.title")}
				stat={t("admin.members.stat", {
					members: total,
					sections: sections.length,
				})}
				onBack={onBack}
				onSave={onSave}
				isSyncing={isSyncing}
				unsaved={unsaved}
				addItem={addSection}
				addItemLabel={t("admin.members.new_section")}
			/>

			<div className="flex flex-col gap-8">
				{sections.map((sec: MembersSection, si: number) => {
					return (
						<div
							// The key is editable: keying on it would drop focus on every keystroke.
							// biome-ignore lint/suspicious/noArrayIndexKey: see above
							key={si}
							className="animate-fade-in rounded-[2rem] border border-white/10 bg-black/40 p-8 md:p-10"
						>
							<div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center">
								<div className="flex-1">
									{sec.key in nl.members.categories ? (
										// Built-in sections take their name from the translations.
										<Heading level={3} variant="yellow" className="text-3xl">
											{t(`members.categories.${sec.key}`)}
										</Heading>
									) : (
										<Input
											id={`section-key-${si}`}
											label={t("admin.members.section_name")}
											value={sec.key.replace(/_/g, " ")}
											onChange={(e) => updateKey(si, e.target.value)}
											placeholder={t("admin.members.section_name")}
										/>
									)}
								</div>
								<div className="md:text-right">
									<div className="mt-2 text-xs tracking-widest text-white/60 uppercase">
										{t("admin.members.section_stat", {
											count: sec.names.length,
										})}
									</div>
								</div>
							</div>

							<div className="mb-8 flex min-h-[40px] flex-wrap items-center gap-3">
								{sec.names.length === 0 && (
									<span className="text-sm text-white/40 italic">
										{t("admin.members.no_members")}
									</span>
								)}
								{sec.names
									.sort((a: string, b: string) => a.localeCompare(b))
									.map((name: string, ni: number) => (
										<Badge
											key={name}
											variant="dark"
											size="sm"
											className="group flex items-center gap-2 border border-white/15 px-3 pr-2"
										>
											<span className="font-body">{name}</span>
											<button
												type="button"
												onClick={() => removeName(si, ni)}
												className="text-pret-red/30 hover:text-pret-red text-lg leading-none transition-colors"
												aria-label={t("admin.members.remove_aria", { name })}
											>
												<X />
											</button>
										</Badge>
									))}
							</div>

							<div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
								<div className="flex w-full flex-1">
									<Input
										id={`add-name-${si}`}
										value={newNames[si] || ""}
										onChange={(e) =>
											setNewNames((p) => ({ ...p, [si]: e.target.value }))
										}
										onKeyDown={(e) => e.key === "Enter" && addName(si)}
										placeholder={t("admin.members.add_name_placeholder")}
										className="rounded-r-none border-r-0"
									/>
									<Button
										variant="outline"
										onClick={() => addName(si)}
										className="flex h-auto items-center justify-center rounded-l-none px-4"
										aria-label={t("admin.members.add_name")}
									>
										<Plus />
									</Button>
								</div>
								<Button
									variant="ghost"
									onClick={() => deleteSection(si)}
									size="md"
									className="inline-flex items-center gap-2"
								>
									<Trash />
									{t("admin.members.delete_section")}
								</Button>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
