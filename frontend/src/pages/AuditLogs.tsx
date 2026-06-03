import { useMemo, useState, type ReactNode } from "react";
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
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { AuditLog } from "../api/types";
import TablePaginationBar from "../components/TablePaginationBar";
import { useAuditLogs } from "../hooks/useAuditLogs";
import { clampPage, getMaxPage, paginateItems } from "../utils/pagination";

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

function DetailRow({
  label,
  children,
  alignTop,
}: {
  label: string;
  children: ReactNode;
  alignTop?: boolean;
}) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "140px 1fr" },
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        overflow: "hidden",
        bgcolor: "background.paper",
      }}
    >
      <Box
        sx={{
          px: 2,
          py: 1.5,
          bgcolor: "action.hover",
          borderBottom: { xs: 1, sm: 0 },
          borderRight: { sm: 1 },
          borderColor: "divider",
          display: "flex",
          alignItems: alignTop ? "flex-start" : "center",
        }}
      >
        <Typography
          variant="caption"
          sx={{
            fontWeight: 700,
            color: "text.primary",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            fontSize: "0.7rem",
          }}
        >
          {label}
        </Typography>
      </Box>
      <Box
        sx={{
          px: 2,
          py: 1.5,
          display: "flex",
          alignItems: alignTop ? "flex-start" : "center",
          minWidth: 0,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default function AuditLogs() {
  const { data: logs = [], isLoading, isError, error } = useAuditLogs();
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const [logPage, setLogPage] = useState(0);
  const [logRowsPerPage, setLogRowsPerPage] = useState(10);

  const sortedLogs = useMemo(
    () =>
      [...logs].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [logs],
  );

  const logMaxPage = getMaxPage(sortedLogs.length, logRowsPerPage);
  const safeLogPage = clampPage(logPage, logMaxPage);
  const paginatedLogs = paginateItems(sortedLogs, safeLogPage, logRowsPerPage);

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
              {sortedLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No audit logs yet.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedLogs.map((log) => (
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
          <TablePaginationBar
            count={sortedLogs.length}
            page={safeLogPage}
            rowsPerPage={logRowsPerPage}
            onPageChange={setLogPage}
            onRowsPerPageChange={setLogRowsPerPage}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </TableContainer>
      )}

      <Dialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Audit log details</DialogTitle>
        <DialogContent dividers sx={{ bgcolor: "background.default" }}>
          {selected && (
            <Stack spacing={1.5}>
              <DetailRow label="Log ID">
                <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                  {selected.id}
                </Typography>
              </DetailRow>
              <DetailRow label="Query ID">
                <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                  {selected.query_id}
                </Typography>
              </DetailRow>
              <DetailRow label="Status">
                <Chip
                  label={selected.status}
                  size="small"
                  color={statusColor(selected.status)}
                />
              </DetailRow>
              <DetailRow label="Created">
                <Typography variant="body2">
                  {formatDate(selected.created_at)}
                </Typography>
              </DetailRow>
              <DetailRow label="Original draft" alignTop>
                <Typography
                  variant="body2"
                  sx={{
                    whiteSpace: "pre-wrap",
                    color: "text.primary",
                    lineHeight: 1.6,
                  }}
                >
                  {selected.original_draft}
                </Typography>
              </DetailRow>
              <DetailRow label="Final draft" alignTop>
                <Typography
                  variant="body2"
                  sx={{
                    whiteSpace: "pre-wrap",
                    color: "text.primary",
                    lineHeight: 1.6,
                  }}
                >
                  {selected.final_draft}
                </Typography>
              </DetailRow>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
