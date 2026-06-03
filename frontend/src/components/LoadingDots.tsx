import { Box, Typography } from "@mui/material";

type LoadingDotsProps = {
  message?: string;
};

export default function LoadingDots({
  message = "Please wait",
}: LoadingDotsProps) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        py: 2,
        "@keyframes dot-jump": {
          "0%, 80%, 100%": {
            transform: "translateY(0)",
            opacity: 0.35,
          },
          "40%": {
            transform: "translateY(-8px)",
            opacity: 1,
          },
        },
      }}
    >
      <Typography variant="body1" color="text.secondary">
        {message}
      </Typography>
      <Box sx={{ display: "inline-flex", alignItems: "flex-end", gap: 0.75, pb: 0.5 }}>
        {[0, 1, 2].map((index) => (
          <Box
            key={index}
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              bgcolor: "primary.main",
              animation: "dot-jump 1.2s infinite ease-in-out",
              animationDelay: `${index * 0.15}s`,
            }}
          />
        ))}
      </Box>
    </Box>
  );
}
