import { ArrowBigLeft, Plus, Save } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";

type AdminTopBarProps = {
	title: string;
	stat: string;
	onBack: () => void;
	onSave?: () => void;
	isSyncing?: boolean;
	unsaved?: boolean;
	addItem?: () => void;
	addItemLabel?: string;
	children?: React.ReactNode;
	hideSaveButton?: boolean;
};

export const AdminTopBar = ({
	title,
	stat,
	onBack,
	onSave,
	isSyncing,
	unsaved,
	addItem,
	addItemLabel,
	children,
	hideSaveButton,
}: AdminTopBarProps) => {
	const { t } = useTranslation();

	return (
		<div className="animate-fade-in mb-12 flex items-center gap-6">
			<Button
				className="inline-flex items-center gap-2"
				variant="ghost"
				size="sm"
				onClick={onBack}
				aria-label={t("admin.back")}
			>
				<ArrowBigLeft />
			</Button>
			<div className="flex-1">
				<Heading level={2} variant="yellow" className="text-5xl md:text-6xl">
					{title}
				</Heading>
				<div className="mt-2 text-xs tracking-[2px] text-white/60 uppercase">
					{stat}
				</div>
			</div>
			{unsaved && (
				<output className="text-pret-yellow text-sm font-bold">
					{t("admin.unsaved")}
				</output>
			)}
			<div className="flex gap-2">
				{children}
				{!hideSaveButton && (
					<Button
						className="inline-flex items-center gap-2"
						variant="primary"
						size="sm"
						onClick={onSave}
						disabled={isSyncing}
					>
						<Save />{" "}
						{isSyncing
							? t("admin.landing.saving")
							: t("admin.members.save_cloud")}
					</Button>
				)}
				{addItem && (
					<Button
						className="inline-flex items-center gap-2"
						variant="outline"
						size="sm"
						onClick={addItem}
					>
						<Plus />
						{addItemLabel}
					</Button>
				)}
			</div>
		</div>
	);
};
