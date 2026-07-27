// seed/seed.js
// Populates the database with dummy users, posts, comments, and follow
// relationships for quick testing. Run with: npm run seed

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');

const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');

const DUMMY_PASSWORD = 'password123'; // same password for all dummy users, for easy testing

const dummyUsers = [
  { username: 'alice', email: 'alice@example.com', fullName: 'Alice Johnson', bio: 'Coffee lover ☕ | Traveler ✈️' },
  { username: 'bob', email: 'bob@example.com', fullName: 'Bob Smith', bio: 'Full-stack developer 💻' },
  { username: 'carol', email: 'carol@example.com', fullName: 'Carol Davis', bio: 'Photographer 📸 | Nature enthusiast' },
  { username: 'dave', email: 'dave@example.com', fullName: 'Dave Wilson', bio: 'Gamer 🎮 | Tech geek' },
  { username: 'emma', email: 'emma@example.com', fullName: 'Emma Brown', bio: 'Foodie 🍕 | Chef in training' },
];

const dummyCaptions = [
  'Beautiful sunset today! 🌅',
  'Just finished a great workout 💪',
  'Coding all night, shipping features 🚀',
  'Weekend vibes with friends 🎉',
  'New recipe I tried today, turned out amazing! 🍝',
  'Exploring the city streets 🏙️',
  'Reading a great book this evening 📚',
  'Throwback to last summer\'s trip 🏖️',
];

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('🧹 Clearing existing data...');
    await User.deleteMany();
    await Post.deleteMany();
    await Comment.deleteMany();
    await Follow.deleteMany();

    console.log('👤 Creating dummy users...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(DUMMY_PASSWORD, salt);

    const createdUsers = await User.insertMany(
      dummyUsers.map((u) => ({ ...u, password: hashedPassword }))
    );

    console.log('📝 Creating dummy posts...');
    const createdPosts = [];
    for (let i = 0; i < createdUsers.length; i++) {
      // Each user gets 2-3 posts
      const numPosts = 2 + (i % 2);
      for (let j = 0; j < numPosts; j++) {
        const post = await Post.create({
          user: createdUsers[i]._id,
          caption: dummyCaptions[(i + j) % dummyCaptions.length],
          image: '', // no image by default; users can upload their own via the UI
        });
        createdPosts.push(post);
      }
      await User.findByIdAndUpdate(createdUsers[i]._id, { postsCount: numPosts });
    }

    console.log('❤️  Adding likes...');
    for (const post of createdPosts) {
      // Random subset of users like each post
      const likers = createdUsers
        .filter((u) => u._id.toString() !== post.user.toString())
        .filter(() => Math.random() > 0.4);
      post.likes = likers.map((u) => u._id);
      await post.save();
    }

    console.log('💬 Adding comments...');
    const sampleComments = ['Love this! 😍', 'Awesome post!', 'So cool 🔥', 'Nice one!', 'Totally agree!'];
    for (const post of createdPosts) {
      const commenters = createdUsers.filter((u) => u._id.toString() !== post.user.toString()).slice(0, 2);
      for (const commenter of commenters) {
        await Comment.create({
          post: post._id,
          user: commenter._id,
          text: sampleComments[Math.floor(Math.random() * sampleComments.length)],
        });
        post.commentsCount += 1;
      }
      await post.save();
    }

    console.log('🔗 Creating follow relationships...');
    // Make every user follow the next two users (circular), so everyone has followers/following
    for (let i = 0; i < createdUsers.length; i++) {
      for (let offset = 1; offset <= 2; offset++) {
        const targetIndex = (i + offset) % createdUsers.length;
        if (targetIndex === i) continue;
        await Follow.create({
          follower: createdUsers[i]._id,
          following: createdUsers[targetIndex]._id,
        });
        await User.findByIdAndUpdate(createdUsers[i]._id, { $inc: { followingCount: 1 } });
        await User.findByIdAndUpdate(createdUsers[targetIndex]._id, { $inc: { followersCount: 1 } });
      }
    }

    console.log('\n✅ Seed complete!');
    console.log('----------------------------------------------------');
    console.log('Dummy accounts (all use the same password):');
    dummyUsers.forEach((u) => console.log(`  username: ${u.username}  |  email: ${u.email}`));
    console.log(`  password: ${DUMMY_PASSWORD}`);
    console.log('----------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
