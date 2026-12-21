import { NextRequest, NextResponse } from "next/server";
import { firebaseConfig } from "@/firebase/firebase";

export const dynamic = "force-dynamic";

/**
 * TypeScript route handler serving the Firebase Cloud Messaging service worker
 * at /firebase-messaging-sw.js so no standalone .js file is needed in public/.
 */
export function GET(req: NextRequest) {
	const params = req.nextUrl.searchParams;
	const config = {
		apiKey: params.get("apiKey") || firebaseConfig.apiKey || "",
		authDomain: params.get("authDomain") || firebaseConfig.authDomain || "",
		projectId: params.get("projectId") || firebaseConfig.projectId || "",
		messagingSenderId: params.get("messagingSenderId") || firebaseConfig.messagingSenderId || "",
		appId: params.get("appId") || firebaseConfig.appId || "",
	};

	const hasConfig = Boolean(config.apiKey && config.projectId && config.messagingSenderId && config.appId);
	const script = `
importScripts("https://www.gstatic.com/firebasejs/11.2.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.2.0/firebase-messaging-compat.js");

const config = ${JSON.stringify(config)};

if (${hasConfig ? "true" : "false"}) {
	firebase.initializeApp(config);
	firebase.messaging();
}
`.trim();

	return new NextResponse(script, {
		status: 200,
		headers: {
			"Content-Type": "application/javascript; charset=utf-8",
			"Cache-Control": "no-store",
			"Service-Worker-Allowed": "/firebase-cloud-messaging-push-scope",
		},
	});
}
