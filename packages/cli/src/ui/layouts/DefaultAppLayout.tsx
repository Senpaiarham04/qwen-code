/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import type React from 'react';
import { useEffect, useRef } from 'react';
import { Box } from 'ink';
import { MainContent } from '../components/MainContent.js';
import { DialogManager } from '../components/DialogManager.js';
import { Composer } from '../components/Composer.js';
import { ExitWarning } from '../components/ExitWarning.js';
import { StickyTodoList } from '../components/StickyTodoList.js';
import { BtwMessage } from '../components/messages/BtwMessage.js';
import { AgentTabBar } from '../components/agent-view/AgentTabBar.js';
import { AgentChatView } from '../components/agent-view/AgentChatView.js';
import { AgentComposer } from '../components/agent-view/AgentComposer.js';
import { LiveAgentPanel } from '../components/background-view/LiveAgentPanel.js';
import { useUIState } from '../contexts/UIStateContext.js';
import { useUIActions } from '../contexts/UIActionsContext.js';
import { useAgentViewState } from '../contexts/AgentViewContext.js';
import { useTerminalSize } from '../hooks/useTerminalSize.js';
import { StreamingState } from '../types.js';
import { getStickyTodoMaxVisibleItems } from '../utils/todoSnapshot.js';
import { getDialogMaxHeight } from '../utils/layoutUtils.js';

export const DefaultAppLayout: React.FC = () => {
  const uiState = useUIState();
  const { refreshStatic } = useUIActions();
  const { activeView, agents } = useAgentViewState();
  const { columns: terminalWidth } = useTerminalSize();
  const hasAgents = agents.size > 0;
  const isAgentTab = activeView !== 'main' && agents.has(activeView);

  // Split-screen layout: 60% left (chat output), 40% right (input + todos)
  const leftWidth = Math.floor(terminalWidth * 0.6);
  const rightWidth = terminalWidth - leftWidth - 1; // 1 char gap
  const stickyTodoWidth = Math.min(rightWidth, 64);
  const stickyTodoMaxVisibleItems = getStickyTodoMaxVisibleItems(
    uiState.terminalHeight,
  );
  const dialogMaxHeight = getDialogMaxHeight(
    uiState.terminalHeight,
    uiState.staticExtraHeight,
  );
  const dialogHeight = uiState.constrainHeight ? dialogMaxHeight : undefined;
  const shouldShowStickyTodos =
    uiState.stickyTodos !== null &&
    !uiState.dialogsVisible &&
    !uiState.isFeedbackDialogOpen &&
    uiState.streamingState !== StreamingState.WaitingForConfirmation;

  // Clear terminal on view switch so previous view's <Static> output
  // is removed. refreshStatic clears the terminal and bumps the
  // historyRemountKey so MainContent's <Static> re-renders all items
  // when switching back.
  const prevViewRef = useRef(activeView);
  useEffect(() => {
    if (prevViewRef.current !== activeView) {
      prevViewRef.current = activeView;
      refreshStatic();
    }
  }, [activeView, refreshStatic]);

  return (
    <Box flexDirection="row" width={terminalWidth}>
      {isAgentTab ? (
        <>
          {/* Agent view: chat history + agent-specific composer */}
          <AgentChatView agentId={activeView} />
          <Box flexDirection="column" ref={uiState.mainControlsRef}>
            <AgentComposer key={activeView} agentId={activeView} />
            <ExitWarning />
          </Box>
        </>
      ) : (
        <>
          {/* Left panel (60%): conversation history */}
          <Box width={leftWidth} flexDirection="column">
            <MainContent />
          </Box>

          {/* Right panel (40%): todos + composer + dialogs */}
          <Box
            width={rightWidth}
            flexDirection="column"
            ref={uiState.mainControlsRef}
          >
            {uiState.dialogsVisible ? (
              <Box
                marginX={1}
                flexDirection="column"
                width={rightWidth - 2}
                height={dialogHeight}
                overflow={uiState.constrainHeight ? 'hidden' : undefined}
              >
                <DialogManager
                  terminalWidth={rightWidth}
                  addItem={uiState.historyManager.addItem}
                />
              </Box>
            ) : (
              <>
                {shouldShowStickyTodos && (
                  <StickyTodoList
                    todos={uiState.stickyTodos!}
                    width={stickyTodoWidth}
                    maxVisibleItems={stickyTodoMaxVisibleItems}
                  />
                )}
                {uiState.btwItem && (
                  <Box marginX={1} width={rightWidth - 2}>
                    <BtwMessage
                      btw={uiState.btwItem.btw}
                      containerWidth={rightWidth}
                    />
                  </Box>
                )}
                <Composer />
              </>
            )}
            <ExitWarning />
            {!uiState.dialogsVisible && <LiveAgentPanel width={rightWidth} />}
          </Box>
        </>
      )}

      {/* Tab bar: visible whenever in-process agents exist and input is active */}
      {hasAgents && !uiState.dialogsVisible && <AgentTabBar />}
    </Box>
  );
};
