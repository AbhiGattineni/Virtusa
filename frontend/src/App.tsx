import { AppBar, Box, Button, Toolbar, Typography } from "@mui/material";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import AuditLogs from "./pages/AuditLogs";
import QueryTracking from "./pages/QueryTracking";

function AppLayout() {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        width: "100%",
      }}
    >
      <AppBar position="static">
        <Toolbar sx={{ width: "100%" }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            NovaDesk Support
          </Typography>
          <Button color="inherit" component={Link} to="/">
            Queries
          </Button>
          <Button color="inherit" component={Link} to="/audit">
            Audit
          </Button>
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flexGrow: 1, width: "100%" }}>
        <Routes>
          <Route path="/" element={<QueryTracking />} />
          <Route path="/audit" element={<AuditLogs />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
