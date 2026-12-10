"use client";
import Loading from "@/components/common/Loading";
import { store } from "@/store/store";
import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { persistStore } from "redux-persist";
import { PersistGate } from "redux-persist/integration/react";

export const persistor = persistStore(store);

export function ReduxProvider({ children }: { children: React.ReactNode }) {
	const [isClient, setIsClient] = useState(false);

	useEffect(() => {
		setIsClient(true);
	}, []);

	return (
		<Provider store={store}>
			{isClient ? (
				<PersistGate loading={<Loading />} persistor={persistor}>
					{children}
				</PersistGate>
			) : (
				// On the server or with JS disabled, render the children directly.
				children
			)}
		</Provider>
	);
}
