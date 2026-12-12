import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

const Auth = lazy(() => import("./pages/auth/loginPage"));
const HomePage = lazy(() => import("./pages/dashboard/homePage"));
const MeetingRoom = lazy(() => import("./pages/meeting/MeetingRoom"));

function App() {
  return (
    <div className="app h-full w-full overflow-hidden overscroll-none select-none">
      <Suspense
        fallback={
          <div className="grid h-full place-items-center bg-[var(--ms-bg)] text-[var(--ms-text-muted)]">
            Loading…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/room" element={<MeetingRoom />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default App;
