import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { submitQuery } from "../api/queries";
import LoadingDots from "../components/LoadingDots";
import { useQueries } from "../hooks/useQueries";
import { useUIStore } from "../store/uiStore";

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

export default function QueryTracking() {
  const queryClient = useQueryClient();
  const { data: queries = [], isLoading, isError, error } = useQueries();
  const selectedQueryId = useUIStore((s) => s.selectedQueryId);
  const editMode = useUIStore((s) => s.editMode);
  const setSelectedQueryId = useUIStore((s) => s.setSelectedQueryId);
  const setEditMode = useUIStore((s) => s.setEditMode);

  const [editDraft, setEditDraft] = useState("");
  const [newQueryOpen, setNewQueryOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [queryText, setQueryText] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: submitQuery,
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: ["queries"] });
      setSelectedQueryId(record.id);
      setNewQueryOpen(false);
      setCustomerName("");
      setQueryText("");
      setSubmitError(null);
    },
    onError: (err) => {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit query",
      );
    },
  });

  const activeId = selectedQueryId ?? queries[0]?.id ?? null;
  const selected = queries.find((q) => q.id === activeId) ?? null;

  const draftValue = editMode ? editDraft : "";

  const handleSelect = (id: string) => {
    setSelectedQueryId(id);
  };

  const handleEdit = () => {
    setEditDraft(draftValue);
    setEditMode(true);
  };

  const handleCancelEdit = () => {
    setEditMode(false);
  };

  const handleSaveEdit = () => {
    setEditMode(false);
  };

  const actionsDisabled = !selected || editMode;

  const handleOpenNewQuery = () => {
    setSubmitError(null);
    setNewQueryOpen(true);
  };

  const handleCloseNewQuery = () => {
    if (submitMutation.isPending) return;
    setNewQueryOpen(false);
    setSubmitError(null);
  };

  const handleSubmitNewQuery = () => {
    const trimmedQuery = queryText.trim();
    if (!trimmedQuery) {
      setSubmitError("Query text is required.");
      return;
    }
    submitMutation.mutate({
      customer_name: customerName.trim() || "N/A",
      query_text: trimmedQuery,
    });
  };

  return (
    <Box sx={{ width: "100%", minHeight: "calc(100vh - 64px)" }}>
      <Box
        sx={{
          px: 3,
          py: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Typography variant="h5">Customer Support Agent</Typography>
        <Button variant="contained" onClick={handleOpenNewQuery}>
          New Query
        </Button>
      </Box>

      <Dialog
        open={newQueryOpen}
        onClose={handleCloseNewQuery}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>New customer query</DialogTitle>
        <DialogContent>
          {submitMutation.isPending ? (
            <LoadingDots message="Generating AI draft" />
          ) : (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {submitError && <Alert severity="error">{submitError}</Alert>}
              <TextField
                label="Customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                fullWidth
                autoFocus
              />
              <TextField
                label="Customer query"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                fullWidth
                multiline
                minRows={4}
                required
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseNewQuery} disabled={submitMutation.isPending}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmitNewQuery}
            disabled={submitMutation.isPending}
          >
            Submit
          </Button>
        </DialogActions>
      </Dialog>

      {isError && (
        <Alert severity="error" sx={{ m: 2 }}>
          Failed to load queries.{" "}
          {error instanceof Error ? error.message : "Unknown error"}
        </Alert>
      )}

      <Box sx={{ display: "flex", height: "calc(100vh - 128px)" }}>
        <Paper
          square
          variant="outlined"
          sx={{
            width: 280,
            flexShrink: 0,
            borderTop: 0,
            borderRadius: 0,
            overflow: "auto",
          }}
        >
          {isLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <List disablePadding>
              {queries.length === 0 ? (
                <Typography sx={{ p: 2 }} color="text.secondary" variant="body2">
                  No queries yet.
                </Typography>
              ) : (
                queries.map((query) => (
                  <ListItemButton
                    key={query.id}
                    selected={activeId === query.id}
                    onClick={() => handleSelect(query.id)}
                    alignItems="flex-start"
                  >
                    <ListItemText
                      primary={query.customer_name}
                      sx={{ "& .MuiListItemText-primary": { fontWeight: 600 } }}
                      secondary={query.query_text}
                      slotProps={{
                        secondary: { noWrap: true, sx: { maxWidth: 240 } },
                      }}
                    />
                  </ListItemButton>
                ))
              )}
            </List>
          )}
        </Paper>

        <Box
          sx={{
            flexGrow: 1,
            p: 3,
            overflow: "auto",
            bgcolor: "background.default",
          }}
        >
          {isLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : !selected ? (
            <Typography color="text.secondary" sx={{ mt: 4 }}>
              Select a query from the list to review the AI draft.
            </Typography>
          ) : (
            <Stack spacing={3} sx={{ maxWidth: 900 }}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  flexWrap: "wrap",
                }}
              >
                <Typography variant="h6">Selected Query</Typography>
                <Chip
                  label={selected.status}
                  size="small"
                  color={statusColor(selected.status)}
                />
              </Box>

              <TextField
                label="Customer name"
                value={selected.customer_name}
                fullWidth
                slotProps={{ input: { readOnly: true } }}
              />

              <TextField
                label="Customer query"
                value={selected.query_text}
                fullWidth
                multiline
                minRows={2}
                slotProps={{ input: { readOnly: true } }}
              />

              <TextField
                label="AI draft response"
                value={draftValue}
                onChange={(e) => setEditDraft(e.target.value)}
                fullWidth
                multiline
                minRows={8}
                placeholder="Draft loads when draft API is connected"
                slotProps={{ input: { readOnly: !editMode } }}
                helperText={
                  editMode
                    ? "Edit mode — update the draft, then Save or Cancel."
                    : "Connect GET /api/query/{id}/draft to load AI draft and sources."
                }
              />

              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Source documents
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  No sources loaded.
                </Typography>
              </Box>

              <Divider />

              {editMode ? (
                <Stack direction="row" spacing={2}>
                  <Button variant="contained" onClick={handleSaveEdit}>
                    Save
                  </Button>
                  <Button variant="outlined" onClick={handleCancelEdit}>
                    Cancel edit
                  </Button>
                </Stack>
              ) : (
                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    color="success"
                    disabled={actionsDisabled}
                  >
                    Accept
                  </Button>
                  <Button
                    variant="outlined"
                    disabled={actionsDisabled}
                    onClick={handleEdit}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    disabled={actionsDisabled}
                  >
                    Reject
                  </Button>
                </Stack>
              )}
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}
