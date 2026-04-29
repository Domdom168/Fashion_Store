import { Outlet } from "react-router-dom"
import Dashboard from "../components/Dashboard"
const RootLayout = () => {
  return (
    <>
        <Dashboard />
        <Outlet />
    </>
  )
}

export default RootLayout