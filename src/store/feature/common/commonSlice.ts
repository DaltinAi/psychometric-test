import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface CommonState {
	activeTab: string;
	isApplicationRequirementsOpen: boolean;
	isChatbotOpen: boolean;
	isAuthModalOpen: boolean;
	authModalTab: "login" | "signup";
}

const initialState: CommonState = {
	activeTab: "universities",
	isApplicationRequirementsOpen: false,
	isChatbotOpen: false,
	isAuthModalOpen: false,
	authModalTab: "login",
};

const commonSlice = createSlice({
	name: "common",
	initialState,
	reducers: {
		setAiCourseFinderTab: (state, action) => {
			state.activeTab = action.payload;
		},
		setApplicationRequirementsOpen: (state, action) => {
			state.isApplicationRequirementsOpen = action.payload;
		},
		setChatbotOpen: (state, action: PayloadAction<boolean>) => {
			state.isChatbotOpen = action.payload;
		},
		openAuthModal: (
			state,
			action: PayloadAction<{ tab?: "login" | "signup" } | undefined>,
		) => {
			state.isAuthModalOpen = true;
			if (action.payload?.tab) {
				state.authModalTab = action.payload.tab;
			}
		},
		closeAuthModal: (state) => {
			state.isAuthModalOpen = false;
		},
		setAuthModalTab: (state, action: PayloadAction<"login" | "signup">) => {
			state.authModalTab = action.payload;
		},
	},
});

export const {
	setAiCourseFinderTab,
	setApplicationRequirementsOpen,
	setChatbotOpen,
	openAuthModal,
	closeAuthModal,
	setAuthModalTab,
} = commonSlice.actions;

export default commonSlice.reducer;
