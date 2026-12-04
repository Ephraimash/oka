import { Routes, Route } from "react-router-dom";
import Auth from "./pages/login/loginPage";
import HomePage from "./pages/pages/homePage";
import PP from "./layout/2p";

function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/room" element={<PP />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </div>
  );
}

export default App;
