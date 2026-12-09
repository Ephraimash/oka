import { Routes, Route } from "react-router-dom";
import Auth from "./pages/auth/loginPage";
import HomePage from "./pages/dashboard/homePage";
import MeetingRoom from "./pages/meeting/MeetingRoom";

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/room" element={<MeetingRoom />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </div>
  );
}

export default App;
