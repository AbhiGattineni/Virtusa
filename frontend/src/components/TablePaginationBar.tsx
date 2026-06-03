import { TablePagination } from "@mui/material";

type TablePaginationBarProps = {
  count: number;
  page: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  rowsPerPageOptions?: number[];
};

export default function TablePaginationBar({
  count,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  rowsPerPageOptions = [5, 10, 25],
}: TablePaginationBarProps) {
  if (count === 0) return null;

  return (
    <TablePagination
      component="div"
      count={count}
      page={page}
      onPageChange={(_, newPage) => onPageChange(newPage)}
      rowsPerPage={rowsPerPage}
      onRowsPerPageChange={(event) => {
        onRowsPerPageChange(parseInt(event.target.value, 10));
        onPageChange(0);
      }}
      rowsPerPageOptions={rowsPerPageOptions}
      labelRowsPerPage="Rows"
      size="small"
      sx={{
        borderTop: 1,
        borderColor: "divider",
        ".MuiTablePagination-toolbar": { minHeight: 48 },
        ".MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows": {
          fontSize: "0.75rem",
        },
      }}
    />
  );
}
