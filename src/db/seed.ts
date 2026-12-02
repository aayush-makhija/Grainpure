async function seed() {
  console.log("Database seed scaffold ready.");
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
