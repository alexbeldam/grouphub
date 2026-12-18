import { Route, Routes } from "react-router-dom";
import { AdminPlaceholder, DirectoryHost } from "@/pages";

export function App() {
  return (
    <Routes>
      <Route path='/' element={<DirectoryHost />} />
      <Route path='/admin' element={<AdminPlaceholder />} />
    </Routes>
  );
}
