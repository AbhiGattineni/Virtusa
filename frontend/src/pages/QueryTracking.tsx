import { useMemo, useState } from "react";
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
import {
  approveQuery,
  editQueryDraft,
  rejectQuery,
  submitQuery,
} from "../api/queries";
import LoadingDots from "../components/LoadingDots";
import TablePaginationBar from "../components/TablePaginationBar";
import { useQueries } from "../hooks/useQueries";
import { useQueryDraft } from "../hooks/useQueryDraft";
import { useUIStore } from "../store/uiStore";
import { clampPage, getMaxPage, paginateItems } from "../utils/pagination";

function getDisplayDraft(aiDraft: string, finalDraft: string | null) {
  return finalDraft?.trim() ? finalDraft : aiDraft;
}

function confidenceChipColor(
  level: string,
): "default" | "success" | "warning" {
  switch (level) {
    case "high":
      return "success";
    case "medium":
      return "default";
    default:
      return "warning";
  }
}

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
  const [editError, setEditError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [queryPage, setQueryPage] = useState(0);
  const [queryRowsPerPage, setQueryRowsPerPage] = useState(5);

  const sortedQueries = useMemo(
    () =>
      [...queries].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [queries],
  );

  const queryMaxPage = getMaxPage(sortedQueries.length, queryRowsPerPage);
  const safeQueryPage = clampPage(queryPage, queryMaxPage);
  const paginatedQueries = paginateItems(
    sortedQueries,
    safeQueryPage,
    queryRowsPerPage,
  );

  const submitMutation = useMutation({
    mutationFn: submitQuery,
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: ["queries"] });
      queryClient.invalidateQueries({ queryKey: ["draft", record.id] });
      setSelectedQueryId(record.id);
      setQueryPage(0);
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

  const invalidateQueryData = (queryId: string) => {
    queryClient.invalidateQueries({ queryKey: ["queries"] });
    queryClient.invalidateQueries({ queryKey: ["draft", queryId] });
    queryClient.invalidateQueries({ queryKey: ["auditLogs"] });
  };

  const approveMutation = useMutation({
    mutationFn: approveQuery,
    onSuccess: (_data, queryId) => {
      invalidateQueryData(queryId);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Failed to approve query",
      );
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectQuery,
    onSuccess: (_data, queryId) => {
      invalidateQueryData(queryId);
      setActionError(null);
    },
    onError: (err) => {
      setActionError(
        err instanceof Error ? err.message : "Failed to reject query",
      );
    },
  });

  const editMutation = useMutation({
    mutationFn: ({
      queryId,
      editedText,
    }: {
      queryId: string;
      editedText: string;
    }) => editQueryDraft(queryId, { edited_query_text: editedText }),
    onSuccess: (_data, variables) => {
      invalidateQueryData(variables.queryId);
      setEditMode(false);
      setEditError(null);
    },
    onError: (err) => {
      setEditError(
        err instanceof Error ? err.message : "Failed to save edited draft",
      );
    },
  });

  const activeId = selectedQueryId ?? sortedQueries[0]?.id ?? null;
  const selected = sortedQueries.find((q) => q.id === activeId) ?? null;

  const {
    data: draft,
    isLoading: draftLoading,
    isError: draftError,
    error: draftErrorDetail,
  } = useQueryDraft(activeId);

  const savedDraftText = draft
    ? getDisplayDraft(draft.ai_draft, draft.final_draft)
    : "";
  const draftValue = editMode ? editDraft : savedDraftText;

  const handleSelect = (id: string) => {
    setSelectedQueryId(id);
    setActionError(null);
  };

  const isFinalized =
    selected?.status === "approved" || selected?.status === "rejected";

  const actionPending = approveMutation.isPending || rejectMutation.isPending;

  const handleEdit = () => {
    setEditError(null);
    setEditDraft(savedDraftText);
    setEditMode(true);
  };

  const handleCancelEdit = () => {
    if (editMutation.isPending) return;
    setEditMode(false);
    setEditError(null);
  };

  const handleSaveEdit = () => {
    if (!activeId) return;
    const trimmed = editDraft.trim();
    if (!trimmed) {
      setEditError("Draft text cannot be empty.");
      return;
    }
    setEditError(null);
    editMutation.mutate({ queryId: activeId, editedText: trimmed });
  };

  const actionsDisabled =
    !selected ||
    editMode ||
    draftLoading ||
    draftError ||
    !draft ||
    isFinalized ||
    actionPending;

  const handleAccept = () => {
    if (!activeId || actionsDisabled) return;
    setActionError(null);
    approveMutation.mutate(activeId);
  };

  const handleReject = () => {
    if (!activeId || actionsDisabled) return;
    setActionError(null);
    rejectMutation.mutate(activeId);
  };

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
            width: { xs: 280, sm: 320 },
            flexShrink: 0,
            borderTop: 0,
            borderRadius: 0,
            bgcolor: "background.paper",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <Box sx={{ px: 2.5, pt: 2.5, pb: 1, flexShrink: 0 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Queries
            </Typography>
          </Box>
          {isLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : (
            <>
              <List
                disablePadding
                sx={{ px: 1.5, pb: 1, flex: 1, overflow: "auto" }}
              >
                {sortedQueries.length === 0 ? (
                  <Typography
                    sx={{ px: 1.5, py: 2 }}
                    color="text.secondary"
                    variant="body2"
                  >
                    No queries yet.
                  </Typography>
                ) : (
                  paginatedQueries.map((query) => (
                    <ListItemButton
                      key={query.id}
                      selected={activeId === query.id}
                      onClick={() => handleSelect(query.id)}
                      alignItems="flex-start"
                      sx={{
                        py: 1.75,
                        px: 2,
                        mb: 0.5,
                        borderRadius: 1,
                      }}
                    >
                      <ListItemText
                        primary={query.customer_name}
                        sx={{
                          "& .MuiListItemText-primary": { fontWeight: 600 },
                        }}
                        secondary={query.query_text}
                        slotProps={{
                          secondary: {
                            noWrap: true,
                            sx: { maxWidth: 260, mt: 0.5 },
                          },
                        }}
                      />
                    </ListItemButton>
                  ))
                )}
              </List>
              <TablePaginationBar
                count={sortedQueries.length}
                page={safeQueryPage}
                rowsPerPage={queryRowsPerPage}
                onPageChange={setQueryPage}
                onRowsPerPageChange={setQueryRowsPerPage}
                rowsPerPageOptions={[5, 10, 15]}
              />
            </>
          )}
        </Paper>

        <Box
          sx={{
            flexGrow: 1,
            px: { xs: 2, sm: 4 },
            py: 3,
            overflow: "auto",
            bgcolor: "background.default",
            display: "flex",
            justifyContent: "center",
          }}
        >
          {isLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
              <CircularProgress />
            </Box>
          ) : !selected ? (
            <Typography color="text.secondary" sx={{ mt: 4, textAlign: "center" }}>
              Select a query from the list to review the AI draft.
            </Typography>
          ) : (
            <Stack spacing={3} sx={{ width: "100%", maxWidth: 720 }}>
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

              {draftLoading ? (
                <LoadingDots message="Loading draft" />
              ) : draftError ? (
                <Alert severity="error">
                  Failed to load draft.{" "}
                  {draftErrorDetail instanceof Error
                    ? draftErrorDetail.message
                    : "Unknown error"}
                </Alert>
              ) : (
                <>
                  {draft.llm_error && (
                    <Alert severity="error">
                      AI draft unavailable — showing fallback text. Use a macro or escalate.
                    </Alert>
                  )}
                  {draft.confidence_level && (
                    <Chip
                      label={`${draft.confidence_level} confidence (${Math.round(draft.confidence * 100)}%)`}
                      size="small"
                      color={confidenceChipColor(draft.confidence_level)}
                    />
                  )}
                  {draft.confidence_level === "low" && (
                    <Alert severity="warning">
                      Low confidence — verify against KB before sending.
                    </Alert>
                  )}
                  <TextField
                    label="AI draft response"
                    value={draftValue}
                    onChange={(e) => setEditDraft(e.target.value)}
                    fullWidth
                    multiline
                    minRows={8}
                    slotProps={{ input: { readOnly: !editMode } }}
                    helperText={
                      editMode
                        ? "Edit mode — update the draft, then Save or Cancel."
                        : draft?.final_draft
                          ? "Showing agent-edited version."
                          : "AI-generated draft for agent review."
                    }
                  />

                  <Box>
                    <Typography
                      variant="subtitle2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Source documents
                    </Typography>
                    {draft?.source_ref?.length ? (
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ flexWrap: "wrap", gap: 1 }}
                      >
                        {draft.source_ref.map((source) => (
                          <Chip
                            key={source}
                            label={source}
                            size="small"
                            variant="outlined"
                          />
                        ))}
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No sources cited.
                      </Typography>
                    )}
                  </Box>
                </>
              )}

              <Divider />

              {editError && (
                <Alert severity="error" onClose={() => setEditError(null)}>
                  {editError}
                </Alert>
              )}

              {actionError && (
                <Alert severity="error" onClose={() => setActionError(null)}>
                  {actionError}
                </Alert>
              )}

              {isFinalized && (
                <Alert severity="info">
                  This query has been {selected?.status}. Accept and Reject are
                  no longer available.
                </Alert>
              )}

              {editMode ? (
                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    onClick={handleSaveEdit}
                    disabled={editMutation.isPending}
                  >
                    {editMutation.isPending ? "Saving…" : "Save"}
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={handleCancelEdit}
                    disabled={editMutation.isPending}
                  >
                    Cancel edit
                  </Button>
                </Stack>
              ) : (
                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    color="success"
                    disabled={actionsDisabled}
                    onClick={handleAccept}
                  >
                    {approveMutation.isPending ? "Accepting…" : "Accept"}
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
                    onClick={handleReject}
                  >
                    {rejectMutation.isPending ? "Rejecting…" : "Reject"}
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
