const express = require("express");
const router = express.Router();
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const { verifyToken } = require("../middleware/auth");

// GET all posts
router.get("/", async (req, res) => {
  try {
    const { category, status } = req.query;
    let filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;

    const posts = await Post.find(filter)
      .populate("author", "name")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET my posts
router.get("/my/posts", verifyToken, async (req, res) => {
  try {
    const posts = await Post.find({ author: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET single post with comments
router.get("/:id", async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("author", "name");
    if (!post) return res.status(404).json({ message: "Post not found" });

    const comments = await Comment.find({ post: req.params.id })
      .populate("author", "name")
      .sort({ createdAt: -1 });

    res.json({ post, comments });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// CREATE post
router.post("/", verifyToken, async (req, res) => {
  try {
    const { title, description, category, isAnonymous } = req.body;
    const post = await Post.create({
      title,
      description,
      category,
      isAnonymous,
      author: req.user.id,
    });
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// UPVOTE post
router.put("/:id/upvote", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const alreadyUpvoted = post.upvotes.includes(req.user.id);
    if (alreadyUpvoted) {
      post.upvotes.pull(req.user.id);
    } else {
      post.upvotes.push(req.user.id);
      post.downvotes.pull(req.user.id);
    }

    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// DOWNVOTE post
router.put("/:id/downvote", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const alreadyDownvoted = post.downvotes.includes(req.user.id);
    if (alreadyDownvoted) {
      post.downvotes.pull(req.user.id);
    } else {
      post.downvotes.push(req.user.id);
      post.upvotes.pull(req.user.id);
    }

    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ADD comment
router.post("/:id/comments", verifyToken, async (req, res) => {
  try {
    const { text, isAnonymous } = req.body;
    const comment = await Comment.create({
      post: req.params.id,
      text,
      isAnonymous,
      author: req.user.id,
    });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// DELETE post
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.author.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not allowed" });
    }

    await post.deleteOne();
    await Comment.deleteMany({ post: req.params.id });

    res.json({ message: "Post deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
