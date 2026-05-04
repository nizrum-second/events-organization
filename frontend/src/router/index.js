import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";
import { useEventsStore } from "../stores/events";

const routes = [
	{
		path: "/",
		name: "Home",
		component: () => import("../views/Home.vue"),
	},
	{
		path: "/login",
		name: "Login",
		component: () => import("../views/Login.vue"),
	},
	{
		path: "/register",
		name: "Register",
		component: () => import("../views/Register.vue"),
	},
	{
		path: "/events",
		name: "Events",
		component: () => import("../views/Events.vue"),
	},
	{
		path: "/events/:id",
		name: "EventDetail",
		component: () => import("../views/EventDetail.vue"),
	},
	{
		path: "/events/create",
		name: "CreateEvent",
		component: () => import("../views/CreateEvent.vue"),
		meta: { requiresAuth: true, requiresOrganizer: true },
	},
	{
		path: "/events/edit/:id",
		name: "EditEvent",
		component: () => import("../views/EditEvent.vue"),
		meta: { requiresAuth: true, requiresEventOwner: true },
	},
	{
		path: "/my-events",
		name: "MyEvents",
		component: () => import("../views/MyEvents.vue"),
		meta: { requiresAuth: true, requiresOrganizer: true },
	},
	{
		path: "/my-registrations",
		name: "MyRegistrations",
		component: () => import("../views/MyRegistrations.vue"),
		meta: { requiresAuth: true },
	},
	{
		path: "/profile",
		name: "Profile",
		component: () => import("../views/Profile.vue"),
		meta: { requiresAuth: true },
	},
	{
		path: "/404",
		name: "NotFound",
		component: () => import("../views/NotFound.vue"),
	},
	{
		path: "/:pathMatch(.*)*",
		redirect: "/404",
	},
];

const router = createRouter({
	history: createWebHistory(),
	routes,
});

router.beforeEach(async (to, from, next) => {
	const token = localStorage.getItem("access_token");
	const authStore = useAuthStore();

	// Wait for auth store to be initialized if needed
	if (token && !authStore.user) {
		await authStore.fetchCurrentUser();
	}

	// Check authentication
	if (to.meta.requiresAuth && !token) {
		next("/login");
		return;
	}

	// Check if user is organizer
	if (to.meta.requiresOrganizer && authStore.user?.role !== "organizer") {
		next("/");
		return;
	}

	// Check if user is the event owner
	if (to.meta.requiresEventOwner && token && authStore.user) {
		const eventId = to.params.id;
		if (eventId) {
			try {
				const eventsStore = useEventsStore();
				// Fetch event to check ownership
				const event = await eventsStore.fetchEventDetails(eventId);
				if (event.organizer_id !== authStore.user.id) {
					// User is not the event owner, redirect to event detail page
					next(`/events/${eventId}`);
					return;
				}
			} catch (error) {
				console.error("Failed to verify event ownership:", error);
				next("/404");
				return;
			}
		}
	}

	// Redirect to home if already logged in tries to access login/register
	if ((to.path === "/login" || to.path === "/register") && token) {
		next("/");
		return;
	}

	next();
});

export default router;
