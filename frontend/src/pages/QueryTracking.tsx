import { Box, Typography } from "@mui/material";

export default function QueryTracking() {
  return (
    <Box sx={{ p: 3, textAlign: "left", width: "100%" }}>
      <Typography variant="h5" gutterBottom>
        Customer Support Agent
      </Typography>
      <Typography color="text.secondary">
        Query tracking — sidebar, draft panel, Accept / Edit / Reject (placeholder).
      </Typography>
    </Box>
  );
}
