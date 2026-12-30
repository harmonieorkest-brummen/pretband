import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/atoms/Button";
import { Heading } from "@/components/ui/atoms/Heading";
import { Input } from "@/components/ui/atoms/Input";

export function LoginScreen({
	onSuccess,
}: {
	onSuccess: (token: string) => void;
}) {
	const { t } = useTranslation();
	const [val, setVal] = useState("");
	const [err, setErr] = useState("");
	const [shake, setShake] = useState(false);
	const [loading, setLoading] = useState(false);

	const attempt = async (event?: React.FormEvent<HTMLFormElement>) => {
		event?.preventDefault();
		if (!val) return;
		setLoading(true);
		setErr("");

		try {
			const res = await fetch("https://pretband-backend.vercel.app/api/auth", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ password: val }),
			});

			if (!res.ok) {
				throw new Error(
					res.status === 401
						? "password_error"
						: res.status === 429
							? "too_many_attempts"
							: "server_error",
				);
			}

			const data = await res.json();
			onSuccess(data.token || "authenticated");
		} catch (error) {
			const code = error instanceof Error ? error.message : "";
			setErr(
				["password_error", "too_many_attempts"].includes(code)
					? code
					: "server_error",
			);
			setShake(true);
			setVal("");
			// Only the typo message fades; the others stay until the next attempt.
			if (code === "password_error") setTimeout(() => setErr(""), 2000);
			setTimeout(() => setShake(false), 480);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex min-h-[75vh] items-center justify-center">
			<div className="animate-fade-in w-full max-w-sm p-8 text-center">
				<Heading level={1} variant="yellow" className="mb-2 text-7xl">
					{t("admin.login.title")}
				</Heading>
				<p className="mb-12 text-xs tracking-[3px] text-white/60 uppercase">
					{t("admin.login.subtitle")}
				</p>

				<form
					onSubmit={attempt}
					autoComplete="on"
					className={`${shake ? "animate-wiggle" : ""}`}
				>
					<Input
						id="login-password"
						name="password"
						label={t("admin.login.password_label")}
						type="password"
						value={val}
						onChange={(e) => setVal(e.target.value)}
						placeholder="..."
						disabled={loading}
						autoComplete="current-password"
						className={`text-center text-2xl tracking-[6px] ${err ? "border-pret-red text-pret-red" : ""}`}
					/>
					<div
						role="alert"
						className={`text-pret-red mt-2 min-h-6 text-sm transition-opacity ${err ? "opacity-100" : "opacity-0"}`}
					>
						{err && t(`admin.login.${err}`)}
					</div>

					<Button
						type="submit"
						disabled={loading}
						variant="primary"
						className="mt-6 w-full"
						size="lg"
					>
						{loading ? t("admin.loading") : t("admin.login.login_button")}
					</Button>
				</form>
			</div>
		</div>
	);
}
