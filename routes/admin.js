const express = require("express");
const router = express.Router();
const Post = require("../models/Post");
const { verifyToken, isAdmin } = require("../middleware/auth");

// GET all posts for admin
router.get("/posts", verifyToken, isAdmin, async (req, res) => {
  try {
    const posts = await Post.find()
      .populate("author", "name email")
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// UPDATE post status + admin response
router.put("/posts/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { status, adminResponse } = req.body;

    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { status, adminResponse },
      { new: true },
    );

    if (!post) return res.status(404).json({ message: "Post not found" });

    res.json(post);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
