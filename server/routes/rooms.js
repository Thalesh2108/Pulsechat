import express from 'express';
import Room from '../models/Room.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/rooms
// @desc    Get public rooms and user's private rooms
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch all public rooms OR private rooms where current user is a member
    const rooms = await Room.find({
      $or: [
        { isPrivate: false },
        { isPrivate: true, members: userId }
      ]
    }).populate('members', 'username isOnline lastSeen');

    res.json(rooms);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ message: 'Failed to fetch rooms' });
  }
});

// @route   POST /api/rooms/private
// @desc    Get or create a 1-on-1 private room between logged in user and target user
router.post('/private', protect, async (req, res) => {
  try {
    const { targetUserId } = req.body;
    const currentUserId = req.user._id;

    if (!targetUserId) {
      return res.status(400).json({ message: 'targetUserId is required' });
    }

    if (currentUserId.toString() === targetUserId.toString()) {
      return res.status(400).json({ message: 'Cannot create private chat with yourself' });
    }

    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    // Check if private room already exists between these 2 members
    let room = await Room.findOne({
      isPrivate: true,
      members: { $all: [currentUserId, targetUserId], $size: 2 }
    }).populate('members', 'username isOnline lastSeen');

    if (!room) {
      room = await Room.create({
        isPrivate: true,
        name: `DM_${[currentUserId.toString(), targetUserId.toString()].sort().join('_')}`,
        members: [currentUserId, targetUserId]
      });
      room = await Room.findById(room._id).populate('members', 'username isOnline lastSeen');
    }

    res.status(200).json(room);
  } catch (error) {
    console.error('Error creating/fetching private room:', error);
    res.status(500).json({ message: 'Server error creating private room' });
  }
});

// @route   GET /api/rooms/:roomId/messages
// @desc    Get last 50 messages for a specific room
router.get('/:roomId/messages', protect, async (req, res) => {
  try {
    const { roomId } = req.params;

    const messages = await Message.find({ room: roomId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('sender', 'username isOnline lastSeen');

    // Return in chronological order
    res.json(messages.reverse());
  } catch (error) {
    console.error('Error fetching room messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
});

// @route   GET /api/users
// @desc    Get all users list (except current user)
router.get('/users', protect, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('-password')
      .sort({ isOnline: -1, username: 1 });

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

export default router;
