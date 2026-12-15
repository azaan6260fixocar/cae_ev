import { i as __toESM } from "./rolldown-runtime-9HbhVUby.js";
import { N as DollarSign, T as LogIn, Y as require_react, a as Users, i as Wrench, m as Shield, n as Zap, t as require_jsx_runtime, x as Package } from "./vendor-react-BFpmSl3-.js";
import { n as supabase, t as localDB } from "./index-DWUzklat.js";
// src/components/Login.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var Login = ({ onLogin }) => {
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const users = localDB.getUsers();
	const handleDemoLogin = (user) => {
		localDB.setCurrentUser(user);
		onLogin(user);
	};
	const handleEmailLogin = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		if (supabase) {
			const { data, error: authError } = await supabase.auth.signInWithPassword({
				email,
				password
			});
			if (authError) {
				setError(authError.message);
				setLoading(false);
				return;
			}
			if (data.user) {
				const { data: profile, error: profileError } = await supabase.from("user_profiles").select("*").eq("id", data.user.id).maybeSingle();
				if (profile) {
					localDB.setCurrentUser(profile);
					onLogin(profile);
					setLoading(false);
					return;
				}
				setError(profileError ? `Supabase signed in (${data.user.email}), but reading user_profiles failed: ${profileError.message}` : `Supabase signed in (${data.user.email}), but no row exists in public.user_profiles for user ID ${data.user.id}. Insert your admin row into user_profiles first.`);
				setLoading(false);
				return;
			}
		}
		const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
		if (matched) {
			localDB.setCurrentUser(matched);
			onLogin(matched);
		} else setError("User not found or invalid credentials. Use Demo Mode cards below for instant testing!");
		setLoading(false);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col justify-center items-center p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-4xl w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 text-slate-100",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "md:col-span-5 p-8 flex flex-col justify-between bg-gradient-to-br from-indigo-600 to-blue-700",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center space-x-3 mb-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-white shadow-inner",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-7 h-7 text-amber-300 fill-amber-300" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-xl font-bold tracking-tight text-white",
							children: "CAE EV System"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-indigo-200",
							children: "Spare Parts & Branch Distribution"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-2xl font-extrabold text-white mb-3 leading-snug",
						children: "Dynamic Pricing & Multi-Role Operations"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-indigo-100/90 leading-relaxed",
						children: "Manage 206+ EV spare parts, real-time GST & transport pricing across branches (Kamour, Sasaram, Darbhanga, Arwal, Lahariasarai, Office HQ), dealer orders, packager queues, and accounting ledgers."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8 pt-6 border-t border-white/20 text-xs text-indigo-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Checkpoint 1–4 Fully Implemented" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold text-white mt-1",
						children: "Supabase & LocalStorage Hybrid Engine"
					})]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "md:col-span-7 p-8 bg-slate-900/80 flex flex-col justify-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xl font-bold text-white mb-2",
						children: "Sign in to your Dashboard"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-400 mb-6",
						children: "Enter your credentials or pick any role below for instant demo access."
					}),
					error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-4 p-3 bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs rounded-xl",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleEmailLogin,
						className: "space-y-4 mb-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-300 mb-1",
								children: "Email Address"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "email",
								required: true,
								value: email,
								onChange: (e) => setEmail(e.target.value),
								placeholder: "admin@cae.ev",
								className: "w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-medium text-slate-300 mb-1",
								children: "Password"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								required: true,
								value: password,
								onChange: (e) => setPassword(e.target.value),
								placeholder: "••••••••",
								className: "w-full px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: loading,
								className: "w-full py-3 bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white font-medium rounded-xl text-sm shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center space-x-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loading ? "Authenticating..." : "Sign In" })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mb-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute inset-0 flex items-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-full border-t border-slate-700" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative flex justify-center text-xs uppercase",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "bg-slate-900 px-3 text-slate-400",
								children: "Instant Demo Role Switcher"
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2.5",
						children: users.map((u) => {
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => handleDemoLogin(u),
								className: "flex items-center space-x-2.5 p-3 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/80 hover:border-indigo-500/50 rounded-xl text-left transition-all group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-8 h-8 rounded-lg bg-slate-700/80 flex items-center justify-center group-hover:scale-105 transition-transform",
									children: {
										admin: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "w-4 h-4 text-rose-400" }),
										manager: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-amber-400" }),
										dealer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-4 h-4 text-emerald-400" }),
										accountant: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DollarSign, { className: "w-4 h-4 text-blue-400" }),
										packager: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "w-4 h-4 text-purple-400" })
									}[u.role] || /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wrench, { className: "w-4 h-4 text-slate-300" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "overflow-hidden",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-semibold text-white truncate",
										children: u.full_name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[10px] text-indigo-400 capitalize",
										children: [
											u.role,
											" ",
											u.branch_code ? `(${u.branch_code})` : ""
										]
									})]
								})]
							}, u.id);
						})
					})
				]
			})]
		})
	});
};
export { Login };
