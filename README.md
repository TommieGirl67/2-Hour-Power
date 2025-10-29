# Diabetes AI Assistant Mobile App

A React Native mobile application built with Expo and integrated with Supabase for backend services. This app provides user authentication, real-time glucose monitoring, AI-powered chat, and diabetes management features.

---

## Getting Started

### Prerequisites

- Node.js (latest LTS recommended)  
- npm or yarn  
- Expo CLI (`npm install -g expo-cli`)

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/your-repo-name.git
cd your-repo-name
```

2. Install dependencies:

```bash
npm install
# or
yarn install
```

3. Start the Expo development server:

```bash
npm run start
# or
npx expo start
```

---

## Environment Setup

Create a `.env` file in the project root and add your API credentials:

```env
# Supabase Configuration
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-public-key

# Dexcom API Configuration
EXPO_PUBLIC_DEXCOM_CLIENT_ID=your_dexcom_client_id_here
EXPO_PUBLIC_DEXCOM_CLIENT_SECRET=your_dexcom_client_secret_here

# OpenAI API Configuration
EXPO_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here
```

### Setting up API Credentials:

1. **Supabase**: Replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with your Supabase project details found in the Supabase dashboard.

2. **Dexcom**: 
   - For development, you can use sandbox credentials:
     - `EXPO_PUBLIC_DEXCOM_CLIENT_ID=tNHW70v7AV12Ob500sDLAlA93u7fIV5Q`
     - `EXPO_PUBLIC_DEXCOM_CLIENT_SECRET=SJYfsBmdkYgUWkv3`
   - For production, use your actual Dexcom API credentials from the Dexcom Developer Portal.

3. **OpenAI**: Replace with your OpenAI API key for AI-powered features.

- Ensure `.env` is added to `.gitignore` to keep your keys secure.
- Copy `env.example` to `.env` and replace the placeholder values.

---

## Usage

- Run the app on a simulator or physical device using Expo Go.
- Register or log in with Supabase Auth.
- Connect your Dexcom account to sync glucose data.
- Use the AI assistant to manage your diabetes data and receive personalized recommendations.

---

## Folder Structure

```
/src
  /components      # UI components
  /screens         # Application screens
  /services        # API and Supabase integration
  /contexts        # React context providers
  /utils           # Helper utilities
```
