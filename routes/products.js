const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authmiddle"); // adjust path if needed



function generateCode(length = 8) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

router.post("/save", verifyToken, async (req, res) => {
  const supabase = req.app.locals.supabase;
  const { productName, manufacturer, dateCreated, dateExpired, description, customManufacturer } = req.body;

  console.log("POST /api/save | user:", req.user.name, "| payload:", req.body);

  if (!productName || !manufacturer) {
    return res.status(400).json({ message: "productName and manufacturer are required." });
  }

  try {
    const randomCode = generateCode(10);

    const { error } = await supabase
      .from("items")
      .insert({
        productname:        productName,
        manufacturer:       manufacturer,
        datecreated:        dateCreated   || null,
        dateexpired:        dateExpired   || null,
        description:        description   || null,
        custommanufacturer: customManufacturer || null,
        code:               randomCode,
      });

    if (error) throw error;

    console.log("Inserted item with code:", randomCode);

    res.json({ message: "Saved successfully", code: randomCode });

  } catch (error) {
    console.error("Save error:", error);
    res.status(500).json({ message: "Error saving data" });
  }
});




// GET /api/product/:code
router.get("/product/:code", async (req, res) => {
  const supabase = req.app.locals.supabase;
  const { code } = req.params;

  try {
    const { data, error } = await supabase
      .from("items")
      .select("*")
      .eq("code", code)
      .single();

    if (error || !data) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(data);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});



module.exports = router;