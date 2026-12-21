"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, CheckCheck, Loader2 } from "lucide-react";
import { useNotifications } from "@/hook/useNotifications";
import type { AppNotification } from "@/utils/notificationsApi";

const timeAgo = (iso: string) => {
	const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
	if (minutes < 1) return "just now";
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.round(hours / 24);
	return days < 30 ? `${days}d ago` : new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

/** In-app notification bell for signed-in users (students and school admins). */
const NotificationBell = () => {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const panelRef = useRef<HTMLDivElement>(null);

	const {
		notifications: items,
		unreadCount: unread,
		loading,
		loadingMore,
		hasMore,
		error: failed,
		pushState,
		loadNotifications,
		loadMore,
		markAsRead,
		markAllAsRead,
		turnOnPush,
	} = useNotifications();

	useEffect(() => {
		if (!open) return;
		const onClick = (e: MouseEvent) => {
			if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
		};
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
		document.addEventListener("mousedown", onClick);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onClick);
			document.removeEventListener("keydown", onKey);
		};
	}, [open]);

	const toggle = () => {
		const next = !open;
		setOpen(next);
		if (next) void loadNotifications();
	};

	const openItem = (item: AppNotification) => {
		if (!item.readAt) {
			void markAsRead(item.id);
		}
		if (item.link) {
			setOpen(false);
			const url = new URL(item.link, window.location.origin);
			if (url.origin === window.location.origin) router.push(`${url.pathname}${url.search}`);
			else window.location.assign(item.link);
		}
	};

	return (
		<div ref={panelRef} className="relative">
			<button
				type="button"
				onClick={toggle}
				aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
				aria-expanded={open}
				className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-[#5B6275] transition-colors hover:bg-slate-100 hover:text-[#0B1020]">
				<Bell className="h-4 w-4" />
				{unread > 0 && (
					<span className="absolute -right-0.5 -top-0.5 min-w-[17px] rounded-full bg-blue-600 px-1 text-center text-[10px] font-bold leading-[17px] text-white">
						{unread > 99 ? "99+" : unread}
					</span>
				)}
			</button>

			{open && (
				<div className="absolute right-0 z-[60] mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#0B1020]/10 bg-white shadow-xl">
					<div className="flex items-center justify-between border-b border-[#0B102014] px-4 py-3">
						<span className="text-sm font-semibold text-[#0B1020]">Notifications</span>
						{unread > 0 && (
							<button
								type="button"
								onClick={() => void markAllAsRead()}
								className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline">
								<CheckCheck className="h-3.5 w-3.5" /> Mark all read
							</button>
						)}
					</div>

					{pushState === "default" && (
						<button
							type="button"
							onClick={() => void turnOnPush()}
							className="flex w-full items-center gap-2 border-b border-[#0B102014] bg-blue-50 px-4 py-2.5 text-left text-xs font-medium text-blue-800 hover:bg-blue-100">
							<BellRing className="h-4 w-4 shrink-0" /> Turn on push notifications for updates even when this tab is closed
						</button>
					)}

					<div className="max-h-[380px] overflow-y-auto">
						{loading && !items.length ? (
							<div className="flex items-center justify-center gap-2 py-10 text-sm text-[#5B6275]">
								<Loader2 className="h-4 w-4 animate-spin" /> Loading…
							</div>
						) : failed ? (
							<div className="py-10 text-center text-sm text-[#5B6275]">Couldn&apos;t load notifications.</div>
						) : !items.length ? (
							<div className="py-10 text-center text-sm text-[#5B6275]">You&apos;re all caught up.</div>
						) : (
							<ul>
								{items.map((item) => (
									<li key={item.id}>
										<button
											type="button"
											onClick={() => openItem(item)}
											className={`flex w-full gap-3 border-b border-[#0B10200A] px-4 py-3 text-left transition-colors hover:bg-slate-50 ${item.readAt ? "" : "bg-blue-50/50"}`}>
											<span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.readAt ? "bg-transparent" : "bg-blue-600"}`} />
											<span className="min-w-0 flex-1">
												<span className="block text-sm font-semibold text-[#0B1020]">{item.title}</span>
												<span className="mt-0.5 block text-xs leading-snug text-[#5B6275]">{item.body}</span>
												<span className="mt-1 block text-[11px] text-[#8C93AA]">{timeAgo(item.createdAt)}</span>
											</span>
										</button>
									</li>
								))}
								{hasMore && (
									<li>
										<button
											type="button"
											disabled={loadingMore}
											onClick={() => void loadMore()}
											className="flex w-full items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-blue-700 hover:bg-slate-50 disabled:opacity-60">
											{loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
											{loadingMore ? "Loading…" : "Load older notifications"}
										</button>
									</li>
								)}
							</ul>
						)}
					</div>
				</div>
			)}
		</div>
	);
};

export default NotificationBell;
