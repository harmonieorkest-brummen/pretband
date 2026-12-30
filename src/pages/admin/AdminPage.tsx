import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/atoms/Button";
import { useData } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { LandingScreen } from "@/pages/admin/views/LandingScreen";
import { LoginScreen } from "@/pages/admin/views/LoginScreen";
import type { RedirectRow } from "@/pages/admin/views/RedirectsEditor";
import {
	AuthError,
	persistData,
	saveAgenda,
	saveMembers,
} from "@/utils/adminData";

const AgendaEditor = lazy(() =>
	import("@/pages/admin/views/AgendaEditor").then((m) => ({
		default: m.AgendaEditor,
	})),
);
const MembersEditor = lazy(() =>
	import("@/pages/admin/views/MembersEditor").then((m) => ({
		default: m.MembersEditor,
	})),
);
const GalleryEditor = lazy(() =>
	import("@/pages/admin/views/GalleryEditor").then((m) => ({
		default: m.GalleryEditor,
	})),
);
const RedirectsEditor = lazy(() =>
	import("@/pages/admin/views/RedirectsEditor").then((m) => ({
		default: m.RedirectsEditor,
	})),
);
const Dashboard = lazy(() =>
	import("@/pages/admin/views/Dashboard").then((m) => ({
		default: m.Dashboard,
	})),
);

export default function AdminPanel() {
	const { t } = useTranslation();
	const { showToast } = useToast();
	const [token, setToken] = useState(() =>
		localStorage.getItem("band_admin_token"),
	);
	const navigate = useNavigate();
	const view = useLocation().pathname.split("/")[2] || "landing";
	const setView = useCallback(
		(next: string) =>
			navigate(next === "landing" ? "/admin" : `/admin/${next}`),
		[navigate],
	);
	const { data: contextData, loading, error, refetch } = useData();
	// `saved` is what the server has; a part of `data` that differs is unsaved.
	const [{ data, saved }, setState] = useState<{
		data?: SiteData;
		saved?: SiteData;
	}>({ data: contextData, saved: contextData });
	const [redirectDraft, setRedirectDraft] = useState<RedirectRow[] | null>(
		null,
	);
	const [syncing, setSyncing] = useState(false);

	// A reload replaces only the parts without unsaved changes.
	useEffect(() => {
		if (!contextData) return;
		setState((s) => {
			const keep = <K extends keyof SiteData>(k: K): SiteData[K] =>
				s.data && s.saved && s.data[k] !== s.saved[k]
					? s.data[k]
					: contextData[k];
			return {
				data: { members: keep("members"), agenda: keep("agenda") },
				saved: contextData,
			};
		});
	}, [contextData]);

	const unsaved = {
		members: data?.members !== saved?.members,
		agenda: data?.agenda !== saved?.agenda,
		redirects: redirectDraft !== null,
	};
	const hasUnsaved = unsaved.members || unsaved.agenda || unsaved.redirects;

	useEffect(() => {
		if (!hasUnsaved) return;
		const warn = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [hasUnsaved]);

	const handleChange = (next: SiteData) => {
		setState((s) => ({ ...s, data: next }));
		persistData(next);
	};

	const markSaved = <K extends keyof SiteData>(k: K, value: SiteData[K]) =>
		setState((s) =>
			s.saved ? { ...s, saved: { ...s.saved, [k]: value } } : s,
		);

	const handleLogout = useCallback(() => {
		localStorage.removeItem("band_admin_token");
		setToken(null);
		setView("landing");
	}, [setView]);

	const handleSaveMembers = async () => {
		if (!token || !data) return;
		const keys = data.members.sections.map((s) => s.key);
		if (keys.some((k) => !k) || new Set(keys).size !== keys.length) {
			showToast(t("admin.members.invalid_names"), "error");
			return;
		}
		setSyncing(true);
		try {
			await saveMembers(token, data.members);
			markSaved("members", data.members);
			await refetch();
			showToast(t("admin.toasts.members_success"), "success");
		} catch (err) {
			console.error(err);
			if (err instanceof AuthError) {
				showToast(
					t("admin.toasts.session_expired", "Sessie verlopen, log opnieuw in"),
					"error",
				);
				handleLogout();
			} else {
				showToast(t("admin.toasts.save_error"), "error");
			}
		} finally {
			setSyncing(false);
		}
	};

	const handleSaveAgenda = async () => {
		if (!token || !data) return;
		setSyncing(true);
		try {
			await saveAgenda(token, data.agenda);
			markSaved("agenda", data.agenda);
			await refetch();
			showToast(t("admin.toasts.agenda_success"), "success");
		} catch (err) {
			console.error(err);
			if (err instanceof AuthError) {
				showToast(
					t("admin.toasts.session_expired", "Sessie verlopen, log opnieuw in"),
					"error",
				);
				handleLogout();
			} else {
				showToast(t("admin.toasts.save_error"), "error");
			}
		} finally {
			setSyncing(false);
		}
	};

	const handleLogin = (t: string) => {
		localStorage.setItem("band_admin_token", t);
		setToken(t);
	};

	const confirmLogout = () => {
		if (hasUnsaved && !window.confirm(t("admin.confirm.logout"))) return;
		setState((v) => ({ ...v, data: v.saved }));
		setRedirectDraft(null);
		handleLogout();
	};

	// GitHub Pages sends no frame-ancestors header, so refuse to render framed.
	if (window.top !== window.self) return null;

	if (!token) return <LoginScreen onSuccess={handleLogin} />;

	if (error && !loading && !data)
		return (
			<div
				role="alert"
				className="flex min-h-screen flex-col items-center justify-center gap-6"
			>
				<p className="text-white">{t("admin.load_error")}</p>
				<Button variant="primary" size="sm" onClick={refetch}>
					{t("admin.retry")}
				</Button>
			</div>
		);

	if (!data)
		return (
			<div className="flex min-h-screen items-center justify-center">
				<div className="border-pret-yellow h-12 w-12 animate-spin rounded-full border-t-2 border-b-2" />
				<div className="font-display ml-4 tracking-widest text-white/60 uppercase">
					{t("admin.loading")}
				</div>
			</div>
		);

	if (
		view === "agenda" ||
		view === "members" ||
		view === "gallery" ||
		view === "redirects" ||
		view === "dashboard"
	) {
		return (
			<Suspense
				fallback={
					<div className="flex min-h-screen items-center justify-center">
						<div className="border-pret-yellow h-8 w-8 animate-spin rounded-full border-t-2 border-b-2" />
					</div>
				}
			>
				{view === "agenda" && (
					<AgendaEditor
						unsaved={unsaved.agenda}
						data={data}
						onChange={handleChange}
						onSave={handleSaveAgenda}
						isSyncing={syncing}
						onBack={() => setView("landing")}
					/>
				)}
				{view === "members" && (
					<MembersEditor
						unsaved={unsaved.members}
						data={data}
						onChange={handleChange}
						onSave={handleSaveMembers}
						isSyncing={syncing}
						onBack={() => setView("landing")}
					/>
				)}
				{view === "gallery" && (
					<GalleryEditor
						onBack={() => setView("landing")}
						onLogout={handleLogout}
					/>
				)}
				{view === "redirects" && (
					<RedirectsEditor
						draft={redirectDraft}
						onDraftChange={setRedirectDraft}
						onBack={() => setView("landing")}
						onLogout={handleLogout}
					/>
				)}
				{view === "dashboard" && (
					<Dashboard
						onBack={() => setView("landing")}
						onLogout={handleLogout}
					/>
				)}
			</Suspense>
		);
	}

	return (
		<LandingScreen
			data={data}
			unsaved={unsaved}
			onSelect={setView}
			onLogout={confirmLogout}
		/>
	);
}
