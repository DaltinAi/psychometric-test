// store/store.ts
import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";
import expireReducer from "redux-persist-expire";

import userReducer from "./feature/user/userSlices";
import loaderReducer from "./feature/loader/loaderSlice";
import commonReducer from "./feature/common/commonSlice";
import careerCompassProfileReducer from "./feature/career-compass/profile/profileSlice";
import careerCompassConsentReducer from "./feature/career-compass/consent/consentSlice";
import careerCompassExamReducer from "./feature/career-compass/exam/examSlice";
import careerCompassReportReducer from "./feature/career-compass/report/reportSlice";
import careerCompassProgramsReducer from "./feature/career-compass/programs/programsSlice";
import careerCompassLearnReducer from "./feature/career-compass/learn/learnSlice";
import careerCompassSchoolReducer from "./feature/career-compass/school/schoolSlice";
import careerCompassCounsellorReducer from "./feature/career-compass/counsellor/counsellorSlice";

const persistConfig = {
	key: "root",
	storage,
	// Career Compass data is always refetched from the API.
	blacklist: [
		"common",
		"careerCompassProfile",
		"careerCompassConsent",
		"careerCompassExam",
		"careerCompassReport",
		"careerCompassPrograms",
		"careerCompassLearn",
		"careerCompassSchool",
		"careerCompassCounsellor",
	],
	transforms: [
		expireReducer("userProfile", {
			expireSeconds: 3600,
			expiredState: {},
			autoExpire: true,
		}),
	],
};

const rootReducer = combineReducers({
	userProfile: userReducer,
	loader: loaderReducer,
	common: commonReducer,
	careerCompassProfile: careerCompassProfileReducer,
	careerCompassConsent: careerCompassConsentReducer,
	careerCompassExam: careerCompassExamReducer,
	careerCompassReport: careerCompassReportReducer,
	careerCompassPrograms: careerCompassProgramsReducer,
	careerCompassLearn: careerCompassLearnReducer,
	careerCompassSchool: careerCompassSchoolReducer,
	careerCompassCounsellor: careerCompassCounsellorReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
	reducer: persistedReducer,
	middleware: (getDefaultMiddleware) =>
		getDefaultMiddleware({
			serializableCheck: false,
		}),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
