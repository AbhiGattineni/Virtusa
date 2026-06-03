import { Box, Typography } from "@mui/material";

export default function AuditLogs() {
  return (
    <Box sx={{ p: 3, textAlign: "left", width: "100%" }}>
      <Typography variant="h5" gutterBottom>
        Audit
      </Typography>
      <Typography color="text.secondary">
        Audit logs list with View modal for details (placeholder).
      </Typography>
    </Box>
  );
}
