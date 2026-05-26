const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Category = require('./models/Category');
const Post = require('./models/Post');
const Comment = require('./models/Comment');
const Message = require('./models/Message');
const Vote = require('./models/Vote');
const Notification = require('./models/Notification');
const Flag = require('./models/Flag');

dotenv.config();

const seedDB = async () => {
  try {
    // Connect to database
    await mongoose.connect(
      process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/forum_chat'
    );
    console.log('Seed: Connected to Database...');

    // Clear all existing data
    await User.deleteMany();
    await Category.deleteMany();
    await Post.deleteMany();
    await Comment.deleteMany();
    await Message.deleteMany();
    await Vote.deleteMany();
    await Notification.deleteMany();
    await Flag.deleteMany();
    console.log('Seed: Cleared old collections...');

    // 1. Create Users
    const users = await User.create([
      {
        username: 'alice',
        email: 'alice@example.com',
        password: 'password123',
        role: 'MEMBER'
      },
      {
        username: 'bob',
        email: 'bob@example.com',
        password: 'password123',
        role: 'MEMBER'
      },
      {
        username: 'mod_dan',
        email: 'dan@example.com',
        password: 'password123',
        role: 'MOD'
      },
      {
        username: 'admin_eve',
        email: 'eve@example.com',
        password: 'password123',
        role: 'ADMIN'
      }
    ]);
    console.log(`Seed: Created ${users.length} users...`);

    // Extract user objects
    const [alice, bob, mod, admin] = users;

    // 2. Create Categories
    const categories = await Category.create([
      {
        name: 'General Discussion',
        description: 'Introduce yourself, talk about hobbies, or share news.'
      },
      {
        name: 'JavaScript & React',
        description: 'Discuss modern front-end concepts, libraries, Hooks, and frameworks.'
      },
      {
        name: 'Backend Architecture',
        description: 'Express, NestJS, databases, scaling Websockets, and cloud systems.'
      },
      {
        name: 'Career Guidance',
        description: 'Share resume tips, portfolio reviews, and prep questions.'
      }
    ]);
    console.log(`Seed: Created ${categories.length} categories...`);

    const [generalCat, reactCat, backendCat, careerCat] = categories;

    // 3. Create Posts
    const posts = await Post.create([
      {
        author: admin._id,
        category: generalCat._id,
        title: 'Welcome to the Community Discussion Forum! 👋',
        contentMd: `Welcome everyone! This is a central space to ask questions, share tutorials, and connect.
        
Feel free to introduce yourself in this thread or join the **#general** real-time chat channel in the sidebar! 
        
### Guidelines:
1. Be respectful to fellow learners.
2. Search before asking a question.
3. Use markdown blocks for code formatting.
        
Have fun learning!`,
        tags: ['welcome', 'announcements', 'community'],
        score: 5
      },
      {
        author: bob._id,
        category: reactCat._id,
        title: 'Why is React state updates asynchronous?',
        contentMd: `I am building a counter component and noticed that when I update the state and immediately read it:
\`\`\`javascript
const increment = () => {
  setCount(count + 1);
  console.log(count); // Prints the old value, not the updated one!
}
\`\`\`
Can someone explain why React does this under the hood? How can I access the updated value immediately?`,
        tags: ['react', 'state', 'hooks', 'javascript'],
        score: 2
      },
      {
        author: alice._id,
        category: backendCat._id,
        title: 'Best practices for scaling Socket.IO servers',
        contentMd: `I am developing a real-time chat feature for a medium-scale application. Currently, it works fine on a single node server.
        
However, I am planning for horizontal scaling. What are the best practices? Should I use **Redis Pub/Sub adapter**?
        
Here is my plan:
1. Run multiple instances behind an Nginx load balancer.
2. Use sticky sessions.
3. Sync events via Redis.
        
Would love to hear feedback or alternatives!`,
        tags: ['node', 'socketio', 'redis', 'scaling'],
        score: 4
      }
    ]);
    console.log(`Seed: Created ${posts.length} posts...`);

    const [welcomePost, reactPost, socketPost] = posts;

    // 4. Create Comments
    const comment1 = await Comment.create({
      post: reactPost._id,
      author: alice._id,
      contentMd: `React updates state asynchronously because of **batching**. React groups multiple state updates together into a single re-render to improve performance.
      
If you need to execute code after state changes, you should use the \`useEffect\` hook:
\`\`\`javascript
useEffect(() => {
  console.log("Updated count:", count);
}, [count]);
\`\`\`
Alternatively, you can pass a callback function to the state setter if you need the absolute latest state based on previous values:
\`\`\`javascript
setCount(prevCount => prevCount + 1);
\`\`\`
Hope this helps!`
    });

    // Create a reply comment (threaded reply)
    await Comment.create({
      post: reactPost._id,
      author: bob._id,
      contentMd: `Ah, that makes complete sense! The explanation on batching and \`prevCount\` callback is exactly what I was missing. Thanks Alice!`,
      parentId: comment1._id
    });

    // Comment on socket post
    await Comment.create({
      post: socketPost._id,
      author: admin._id,
      contentMd: `Your proposed architecture is spot on! 
      
Nginx load balancer + sticky sessions is required because Socket.IO starts with HTTP polling before upgrading to WebSockets.
Using the **Redis Adapter** (or Redis Streams) ensures that user messages sent to Server A are received by users connected to Server B.

Another option is to look into **Socket.IO Cluster** utilities or third-party gateways if you want to offload connection state entirely. Good luck!`
    });

    // Manually set comments counts (mongoose post hooks will handle increments for new ones, but let's sync)
    welcomePost.commentsCount = 0;
    reactPost.commentsCount = 2;
    socketPost.commentsCount = 1;
    await welcomePost.save();
    await reactPost.save();
    await socketPost.save();

    // 5. Create some sample real-time Chat messages
    await Message.create([
      {
        room: 'general',
        author: alice._id,
        text: 'Hello everyone! Welcome to the general chat room.'
      },
      {
        room: 'general',
        author: bob._id,
        text: 'Hey Alice! Glad to be here.'
      },
      {
        room: 'general',
        author: mod._id,
        text: 'Hi Alice and Bob. Let me know if you need any help with the forum.'
      },
      {
        room: 'programming',
        author: bob._id,
        text: 'Anyone working on a React project today?'
      },
      {
        room: 'programming',
        author: alice._id,
        text: 'Yes! Im building this community forum platform. Connecting Socket.IO right now.'
      }
    ]);
    console.log('Seed: Created message history...');

    console.log('Seed: Seeding completed successfully! 🎉');
    process.exit(0);
  } catch (err) {
    console.error(`Seed Failed: ${err.message}`);
    process.exit(1);
  }
};

seedDB();
