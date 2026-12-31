'use client';

import { Flexbox } from '@lobehub/ui';

import Conversation from './features/Conversation';
import ChatHydration from './features/Conversation/ChatHydration';

const ChatPage = () => {
  return (
    <>
      <ChatHydration />
      <Flexbox
        height={'100%'}
        style={{ minHeight: 0, overflow: 'hidden', position: 'relative' }}
        width={'100%'}
      >
        <Conversation />
      </Flexbox>
    </>
  );
};

export default ChatPage;
