import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { AuditLog } from "../api/types";
import { useAuditLogs } from "../hooks/useAuditLogs";

function statusColor(
  status: string,
): "default" | "success" | "error" | "warning" | "info" {
  switch (status) {
    case "approved":
      return "success";
    case "rejected":
      return "error";
    case "edited":
      return "warning";
    case "pending":
      return "info";
    default:
      return "default";
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString();
}

function truncateId(id: string, length = 8) {
  return id.length > length ? `${id.slice(0, length)}…` : id;
}

function truncateText(text: string, maxLength = 60) {
  const singleLine = text.replace(/\s+/g, " ").trim();
  return singleLine.length > maxLength
    ? `${singleLine.slice(0, maxLength)}…`
    : singleLine;
}

export default function AuditLogs() {
  const { data: logs = [], isLoading, isError, error } = useAuditLogs();
  const [selected, setSelected] = useState<AuditLog | null>(null);

  return (
    <Box sx={{ p: 3, width: "100%" }}>
      <Typography variant="h5" gutterBottom>
        Audit
      </Typography>

      {isLoading && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Failed to load audit logs.{" "}
          {error instanceof Error ? error.message : "Unknown error"}
        </Alert>
      )}

      {!isLoading && !isError && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Status</TableCell>
                <TableCell>Query ID</TableCell>
                <TableCell>Original draft</TableCell>
                <TableCell>Final draft</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No audit logs yet.
                  </TableCell>
                </TableRow>
              ) : (
                [...logs]
                  .reverse()
                  .map((log) => (
                    <TableRow key={log.id} hover>
                      <TableCell>
                        <Chip
                          label={log.status}
                          size="small"
                          color={statusColor(log.status)}
                        />
                      </TableCell>
                      <TableCell title={log.query_id}>
                        {truncateId(log.query_id)}
                      </TableCell>
                      <TableCell
                        title={log.original_draft}
                        sx={{ maxWidth: 220 }}
                      >
                        <Typography variant="body2" noWrap>
                          {truncateText(log.original_draft)}
                        </Typography>
                      </TableCell>
                      <TableCell title={log.final_draft} sx={{ maxWidth: 220 }}>
                        <Typography variant="body2" noWrap>
                          {truncateText(log.final_draft)}
                        </Typography>
                      </TableCell>
                      <TableCell>{formatDate(log.created_at)}</TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => setSelected(log)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Audit log details</DialogTitle>
        <DialogContent dividers>
          {selected && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Log ID
                </Typography>
                <Typography variant="body2">{selected.id}</Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Query ID
                </Typography>
                <Typography variant="body2">{selected.query_id}</Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Status
                </Typography>
                <Chip
                  label={selected.status}
                  size="small"
                  color={statusColor(selected.status)}
                />
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Created
                </Typography>
                <Typography variant="body2">
                  {formatDate(selected.created_at)}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Original draft
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: "pre-wrap", mt: 0.5 }}
                >
                  {selected.original_draft}
                </Typography>
              </Box>
              <Box>
                <Typography variant="subtitle2" color="text.secondary">
                  Final draft
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: "pre-wrap", mt: 0.5 }}
                >
                  {selected.final_draft}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
