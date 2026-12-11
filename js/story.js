(function () {
  window.BS = window.BS || {};

  function createStoryController(ctx) {
    // ctx provides: getState(), getNPCs(), advanceTime(mins), refreshHUD(),
    //               restartChapter(), returnToMenu(), moveNpcTo(id, x, y, dir)

    function handleCommonScenery(state, targetId) {
      if (targetId === 'elevator_up') {
        ctx.transitionToFloor(2, 2, 4, 'down');
        return true;
      }
      if (targetId === 'elevator_down') {
        ctx.transitionToFloor(1, 2, 4, 'down');
        return true;
      }
      if (targetId === 'lobby_sign') {
        if (state.chapter === 5 && state.ch5) {
          handleCh5LobbyBoard(state);
          return true;
        }
        window.BS.UI.startDialogue([
          {
            speaker: '1F 大廳形象牆',
            speaker_en: '1F Logo Wall',
            portrait: 'reception',
            text: '中研院RCCI實驗室一樓大廳形象牆。這裡是訪客核准拍照區，構圖專業且完全不會拍到管制實驗區內部資訊。',
            text_en: 'Academia Sinica RCCI Lab 1F Logo Wall. This is the designated visitor photo spot—framed safely so no restricted lab information is visible.'
          }
        ]);
        return true;
      }
      if (targetId === 'filing_cabinet') {
        if (state.chapter === 5 && state.ch5) {
          handleCh5FilingCabinet(state);
          return true;
        }
        window.BS.UI.startDialogue([
          {
            speaker: '2F 防火公文櫃與 NDA 歸檔櫃',
            speaker_en: '2F Fireproof Filing Cabinet & NDA Archive',
            portrait: 'desk',
            text: '上鎖管制的 2F 防火公文櫃，用來存放蓋有「機密」印章的紙本實驗紀錄與保密協議正本，借閱皆須在清冊登記。',
            text_en: 'Locked 2F fireproof filing cabinet for Confidential-stamped paper lab logs and original NDA records. All access requires registry sign-out.'
          }
        ]);
        return true;
      }
      if (targetId === 'cleanroom_window') {
        window.BS.UI.startDialogue([
          {
            speaker: '1F 管制實驗區觀測窗',
            speaker_en: '1F Cleanroom Window',
            portrait: 'monitor',
            text: '透過大面玻璃觀測窗可看到一樓管制實驗區的機台運作。門禁告示寫著：「未經授權人員禁止入內，訪客參觀須事前申請並全程陪同。」',
            text_en: 'Equipment operates behind the glass window. Notice: "Authorized personnel only. Visitors require prior registration and continuous escort."'
          }
        ]);
        return true;
      }
      if (targetId === 'conference_door') {
        window.BS.UI.startDialogue([
          {
            speaker: '1F 演講與會議廳',
            speaker_en: '1F Conference Hall',
            portrait: 'poster',
            text: state.chapter === 2
              ? '一樓演講與會議廳，明天研討會前夕燈光已暗。對外公開的海報與簡報，務必先確認授權與版本！'
              : '一樓大型演講與會議廳。舉辦外部交流活動時，來賓須先於大門櫃台登記並遵守拍攝規範。',
            text_en: state.chapter === 2
              ? '1F Conference Hall before tomorrow\'s symposium. Before public presentation, always verify partner authorization and final approved version!'
              : '1F Main Auditorium. For external events, visitors must register at reception and comply with photography policies.'
          }
        ]);
        return true;
      }
      if (targetId === 'notice_board') {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 營業秘密宣導布告欄',
            speaker_en: '2F Trade Secret Notice Board',
            portrait: 'desk',
            text: '【實驗室營業秘密三提醒】\n① 對外給廠商資料：先確認有效 NDA、最小範圍與指定收件人權限。\n② 訪客接待與拍照：提醒先上中心官網填寫保密切結書、一樓登記、全程陪同、拍前巡視白板螢幕樣品。\n③ 論文與海報公開：確認合作授權與專利安排，核准綁定版本。',
            text_en: '【Three Lab Trade Secret Reminders】\n① Sharing data with vendors: verify active NDA, minimal scope, and designated recipient access.\n② Visitor escort & photos: remind visitors to submit the Center website Confidentiality Pledge form, 1F sign-in, continuous escort, inspect whiteboards & screens before shooting.\n③ Papers & posters: verify partner consent and patent status; bind approval to exact version.'
          }
        ]);
        return true;
      }
      return false;
    }

    function interact(target) {
      if (!target) return;
      const state = ctx.getState();

      if (handleCommonScenery(state, target.id)) return;

      if (state.chapter === 5) {
        interactCh5(state, target);
      } else if (state.chapter === 4) {
        interactCh4(state, target);
      } else if (state.chapter === 3) {
        interactCh3(state, target);
      } else if (state.chapter === 2) {
        interactCh2(state, target);
      } else {
        interactCh1(state, target);
      }
    }

    function playIntro() {
      const state = ctx.getState();
      if (state.introShown) return;
      state.introShown = true;

      if (state.chapter === 5) {
        playCh5Intro();
      } else if (state.chapter === 4) {
        playCh4Intro();
      } else if (state.chapter === 3) {
        playCh3Intro();
      } else if (state.chapter === 2) {
        playCh2Intro();
      } else {
        playCh1Intro();
      }
    }

    // =========================================================================
    // CHAPTER 1: 寄出之前
    // =========================================================================
    function playCh1Intro() {
      window.BS.UI.startDialogue([
        {
          speaker: '值班備忘錄（2F 辦公區）',
          speaker_en: 'Duty Memo (2F Office)',
          portrait: 'desk',
          text: '下午 3:40，下班前還有兩件事要處理：\n① 辦公區值班電腦有合作方急著要會議資料的來信。\n② 1F 大門接待處有預約來賓陳先生等候拍照（可由左側樓梯下樓）。',
          text_en: '3:40 PM. Two tasks before clocking out:\n① An urgent email from partner requesting meeting slides on Duty PC.\n② Scheduled visitor Mr. Chen waiting at 1F reception for photography (take stairs on left).'
        },
        {
          speaker: '小安（值班研究助理）',
          speaker_en: 'Xiao-An (Duty Research Assistant)',
          portrait: 'player',
          text: '順序可以自己安排。跟外部廠商交流資料前，記得先確認對方是否已簽署有效 NDA！有不確定的地方，就查電腦合約清單，或問實驗區的阿文與組長辦公室的阿明組長吧！',
          text_en: 'I can tackle them in any order. Before sharing data with external partners, ensure a valid Non-Disclosure Agreement (NDA) is signed! If unsure, check NDA records on PC or consult A-Wen in the lab and Team Lead A-Ming!'
        }
      ]);
    }

    function interactCh1(state, target) {
      switch (target.id) {
        case 'pc':
          handleCh1Computer(state);
          break;
        case 'duty_desk':
          handleCh1DutyDesk(state);
          break;
        case 'npc_lead':
          handleCh1Lead(state);
          break;
        case 'npc_colleague':
          handleCh1Colleague(state);
          break;
        case 'whiteboard':
          handleCh1Whiteboard(state);
          break;
        case 'monitor':
          handleCh1Monitor(state);
          break;
        case 'samples':
          handleCh1Samples(state);
          break;
        case 'reception':
          handleCh1Reception(state);
          break;
        case 'npc_visitor':
          handleCh1Visitor(state);
          break;
      }
    }

    function handleCh1Computer(state) {
      if (state.email.status === 'unread') {
        state.email.status = 'read';
        ctx.advanceTime(2);
        ctx.refreshHUD();
      }

      window.BS.UI.openComputerModal(state, {
        onVerifyNda() {
          state.clues.ndaCheckedInSystem = true;
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.UI.showToast('✅ 已查核 NDA 清單。寄出前請向阿明組長確認分享範圍。', false, 3800);
        },

        onHoldingReply() {
          state.email.usedHoldingReply = true;
          state.email.status = 'holding';
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.startDialogue([
            {
              speaker: '值班電腦',
              portrait: 'pc',
              text: '已回覆蘇小姐：「收到！正在確認會議用核准版本與保密約定範圍，核對完馬上提供給您。」',
            text_en: 'Replied to Ms. Su: "Received! Verifying the approved meeting version and NDA scope. Will provide right after checking."'
            },
            {
              speaker: '小安',
              portrait: 'player',
              text: '先讓對方知道進度，就不用倉促寄出。接下來去問問實驗區的阿文（確認版本）和阿明組長（確認保密約定）吧！',
            text_en: 'Keeping the partner informed avoids rushed mistakes. Next, I will check with A-Wen in 2F lab (for versions) and Team Lead A-Ming (for NDA scope)!'
            }
          ]);
        },

        onSend({ payload, permission }) {
          ctx.advanceTime(4);
          state.email.sentPayload = payload;
          state.email.sentPermission = permission;
          state.email.sentWithNdaCheck = state.clues.ndaScope;

          if (permission === 'public_link' || payload === 'full_folder') {
            state.email.misshared = true;
            state.email.status = 'misshared_active';
            state.email.followupArrived = true;
            state.email.misshareTimeStr = window.BS.State.formatClock(state.timeMinutes);
            ctx.refreshHUD();
            window.BS.Audio.alert();
            window.BS.UI.showToast('🚨 叮咚！合作方蘇小姐立刻回信了，請查看值班電腦！', true, 5000);
            window.BS.UI.startDialogue([
              {
                speaker: '值班電腦（新郵件提醒！）',
                portrait: 'alert',
                text: payload === 'full_folder'
                  ? '剛寄出沒兩分鐘，蘇小姐立刻回信了：\n「小安您好，我點開連結發現裡面還有原始量測數據和製程筆記！我們等等有外部協力廠商會加入，請問這個連結可以直接轉給他們一起看嗎？」'
                  : '剛寄出沒兩分鐘，蘇小姐立刻回信了：\n「小安您好，這個連結免登入誰都能開好方便！我們等等有外部協力廠商會加入，我就直接把連結轉給他們一起看囉？」',
            text_en: payload === 'full_folder'
                  ? 'Just two minutes after sending, Ms. Su replied:\n"Hi Xiao-An, I opened the link and found raw measurements and process notes inside! External subcontractors will join shortly—can we forward this link to them directly?"'
                  : 'Just two minutes after sending, Ms. Su replied:\n"Hi Xiao-An, this link requires no login and is so convenient! External subcontractors will join shortly, so I will forward this link directly to them, okay?"'
              },
              {
                speaker: '小安',
                portrait: 'player',
                text: payload === 'full_folder'
                  ? '糟了！！裡面夾帶了未核准對外的資料，而且合作方還想轉傳給協力廠商！\n得趕快回電腦限制／停用連結存取，再找阿明組長通報才行！'
                  : '糟了！！設成「持連結者皆可存取」，對方隨時可能轉傳給不在保密約定內的協力廠商！\n得趕快回電腦停用公開連結，再找阿明組長通報才行！',
            text_en: payload === 'full_folder'
                  ? 'Oh no! Unapproved sensitive data was included, and the partner wants to forward it to subcontractors!\nI must immediately return to the PC to revoke access, then report to Team Lead A-Ming!'
                  : 'Oh no! Setting it to "Anyone with the link can view" means it could be forwarded to unauthorized subcontractors at any time!\nI must immediately revoke the public link, then report to Team Lead A-Ming!'
              }
            ]);
            return;
          }

          if (state.clues.ndaScope) {
            state.email.status = 'sent_safe';
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.startDialogue([
              {
                speaker: '值班電腦',
                portrait: 'pc',
                text: `已寄出「StarSky_會議用摘要圖_v2（僅圖A、圖B）」給星海科技蘇小姐。\n權限：指定收件人（蘇小姐）唯讀。`,
                text_en: `Sent "StarSky_Meeting_Summary_Figs_v2 (Fig A & Fig B only)" to Ms. Su of Starlight Tech.\nPermission: Designated recipient (Ms. Su) read-only.`
              },
              {
                speaker: '小安',
                portrait: 'player',
                text: '蘇小姐回覆「收到了，圖表很清楚，感謝！」\n我也把實際提供的版本、收件對象和權限順手記下來，交班時才好追溯。',
                text_en: 'Ms. Su replied: "Received! The charts are very clear, thank you!"\nI also recorded the version sent, recipient, and permissions so they can be traced during handover.'
              }
            ]);
          } else {
            state.email.status = 'sent_unverified';
            ctx.refreshHUD();
            window.BS.Audio.confirm();
            window.BS.UI.startDialogue([
              {
                speaker: '值班電腦',
                portrait: 'pc',
                text: '已寄出會議用兩張圖（限定蘇小姐唯讀）。不過寄出前還沒向阿明組長確認 NDA 涵蓋範圍，交班時最好註記一下。',
                text_en: 'Sent 2 meeting figures (designated recipient Ms. Su read-only). However, NDA scope was unverified with Team Lead A-Ming prior to sending; make a note in the handover.'
              }
            ]);
          }
        },

        onRevokeLink() {
          state.email.linkRevoked = true;
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.startDialogue([
            {
              speaker: '值班電腦',
              portrait: 'pc',
              text: '🔒 已立即停用原公開連結！同時回覆蘇小姐說明誤傳了非會議用檔案，請勿轉傳給協力廠商並協助刪除快取。',
              text_en: '🔒 The original public link has been revoked immediately! Also replied to Ms. Su explaining non-meeting files were mistakenly sent, requesting no forwarding to subcontractors and deletion of cached copies.'
            },
            {
              speaker: '小安',
              portrait: 'player',
              text: '連結先鎖住了，但還不能就此算了——不知道對方或協力廠商剛剛有沒有先下載。\n馬上找辦公區的負責人阿明組長完成異常通報！',
              text_en: 'The link is locked down, but we cannot stop here—we do not know if the partner or subcontractors downloaded it already.\nI must report the incident to Team Lead A-Ming in the office immediately!'
            }
          ]);
        },

        onResendSafeAfterFix() {
          state.email.sentSafeAfterFix = true;
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.UI.startDialogue([
            {
              speaker: '值班電腦',
              portrait: 'pc',
              text: '已補寄核准的「StarSky_會議用摘要圖_v2（僅圖A、圖B）」，限定星海科技蘇小姐唯讀。',
              text_en: 'Resent the approved "StarSky_Meeting_Summary_Figs_v2 (Fig A & Fig B only)", restricted to Ms. Su of Starlight Tech (read-only).'
            }
          ]);
        }
      });
    }

    function handleCh1Lead(state) {
      const e = state.email;

      if (e.misshared && !e.reportedToLead) {
        if (!e.linkRevoked) {
          window.BS.UI.startDialogue([
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '小安，看你神色很緊張，發生什麼事了？',
              text_en: 'Xiao-An, you look very nervous. What happened?'
            },
            {
              speaker: '小安',
              portrait: 'player',
              text: '組長，我剛才不小心把星空計畫的測試資料設成公開連結寄給合作方，對方還問能不能轉給協力廠商……',
              text_en: 'Team Lead, I accidentally sent StarSky test data as a public link to the partner, and they just asked if they can forward it to subcontractors...'
            },
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '你第一時間來講是對的！先別慌——請立刻回電腦把那個公開連結停用／改為限制存取，止血後再馬上回來跟我做正式通報！',
              text_en: 'Coming to me immediately was the right move! Don\'t panic—go to the PC right now and revoke/restrict that public link. Stop the leak first, then come back immediately to make a formal incident report!'
            }
          ]);
          return;
        }

        window.BS.UI.startDialogue([
          {
            speaker: '負責人 阿明組長',
            portrait: 'lead',
            text: '小安，你剛才說已經把公開連結停用了。很好，我們現在立刻做異常通報紀錄。通報時要把關鍵資訊講清楚，你打算怎麼說明？',
            text_en: 'Xiao-An, you mentioned you revoked the public link. Good. We will document the incident report right now. Key details must be clear—how do you plan to report it?',
            choices: [
              {
                label: '完整交代四要素：發現時間、涉及檔案範圍、使用的雲端系統與已停權現況（含轉傳待確認）',
                label_en: 'Report all 4 essentials: discovery time, file scope, cloud system used, and current status (including pending subcontractor checks)',
                onSelect: () => {
                  e.reportedToLead = true;
                  e.reportComplete = true;
                  e.status = 'misshared_remediated';
                  state.clues.ndaScope = true;
                  ctx.advanceTime(4);
                  ctx.refreshHUD();
                  window.BS.Audio.success();
                  window.BS.UI.startDialogue([
                    {
                      speaker: '小安',
                      portrait: 'player',
                      text: `阿明組長，我整理好了：\n① 發現時間：約 ${e.misshareTimeStr || '15:46'} 收到蘇小姐回信時發現。\n② 涉及資料：StarSky_TestData 內含原始量測數據與未審製程筆記。\n③ 使用系統：實驗室雲端分享連結（原誤設為持連結者皆可存取）。\n④ 目前情況：已停用公開連結並請對方勿轉傳，但協力廠商是否已取得檔案仍待追蹤確認。`,
                      text_en: `Team Lead A-Ming, I have assembled the report:\n① Discovery Time: Around ${e.misshareTimeStr || '15:46'} upon receiving Ms. Su's reply.\n② Data Involved: StarSky_TestData contains raw measurement data and unreviewed process notes.\n③ System Used: Lab Cloud Share Link (initially misconfigured as Anyone with Link).\n④ Current Status: Public link revoked and recipient asked not to forward; following up on whether subcontractors retrieved files.`
                    },
                    {
                      speaker: '負責人 阿明組長',
                      portrait: 'lead',
                      text: '非常好，資訊很完整，我馬上同步知會資訊／資安窗口並聯絡星海科技主管確認是否留存或轉傳。',
                      text_en: 'Excellent, the information is complete. I will immediately notify IT/security and contact Starlight Tech management to confirm whether files were retained or forwarded.'
                    },
                    {
                      speaker: '負責人 阿明組長',
                      portrait: 'lead',
                      text: '另外提醒你，NDA-CS-2026 只涵蓋「會議用兩張摘要圖」給星海科技專案窗口開會使用。若待會要補寄，記得先跟阿文確認核准版再設定限定對象寄出。',
                      text_en: 'Also a reminder: NDA-CS-2026 only covers the "2 meeting summary figures" for the Starlight Tech project contact. If resending later, verify the approved version with A-Wen and restrict the recipient.'
                    }
                  ]);
                }
              },
              {
                label: '只說「剛剛好像傳錯連結，但我已經關掉了應該沒事」',
                label_en: 'Only say "I might have shared the wrong link earlier, but I turned it off so it should be fine"',
                onSelect: () => {
                  window.BS.UI.startDialogue([
                    {
                      speaker: '負責人 阿明組長',
                      portrait: 'lead',
                      text: '等等，只說「關掉了」不夠喔！如果不記錄「發現時間、涉及哪些資料、透過哪個系統分享、目前處置與轉傳風險」，後續資安窗口和合作方都沒辦法精準追蹤。再重新跟我完整回報一次吧！',
                      text_en: 'Hold on, just saying "I turned it off" isn\'t enough! Without recording "discovery time, data involved, sharing system, current remediation, and forwarding risk", neither security nor the partner can track the impact. Please report again completely!'
                    }
                  ], () => handleCh1Lead(state));
                }
              }
            ]
          }
        ]);
        return;
      }

      const choices = [];
      if (!state.clues.ndaScope) {
        choices.push({
          label: '確認星海科技是否已簽署有效 NDA（保密協議）與提供範圍',
          label_en: 'Verify if Starlight Tech has an active NDA and its authorized scope',
          onSelect: () => {
            window.BS.UI.startDialogue([
              {
                speaker: '負責人 阿明組長',
                portrait: 'lead',
                text: '問得好！跟外部廠商交流研究資料前，第一步一定要先確認「對方到底有沒有簽署有效的 NDA」。\n先考考你：如果今天來要測試資料的廠商「還沒簽 NDA」或「NDA 已經到期」，我們該怎麼做？',
                text_en: 'Great question! Before sharing research data with external partners, the first step is always verifying whether they have signed an active Non-Disclosure Agreement (NDA).\nLet me quiz you: If a partner requesting test data hasn\'t signed an NDA or their NDA has expired, what must we do?',
                choices: [
                  {
                    label: '未簽署或已到期就先不能提供機密資料，須先確認有效 NDA、效期與涵蓋範圍',
                    label_en: 'If unsigned or expired, no confidential data may be provided; verify active NDA, validity, and scope first',
                    onSelect: () => {
                      state.clues.ndaScope = true;
                      ctx.advanceTime(3);
                      ctx.refreshHUD();
                      window.BS.Audio.success();
                      window.BS.UI.startDialogue([
                        {
                          speaker: '負責人 阿明組長',
                          portrait: 'lead',
                          text: '完全正確！沒簽有效 NDA 就把機密交出去，事後很難主張合理保密措施。\n我幫你查過了：星海科技已簽署「NDA-CS-2026」（效期 2026/01/01～2027/12/31），目前在效期內。',
                          text_en: 'Spot on! Disclosing confidential data without an active NDA makes it very difficult to assert reasonable secrecy safeguards later.\nI checked for you: Starlight Tech has signed "NDA-CS-2026" (valid 2026/01/01–2027/12/31), currently active.'
                        },
                        {
                          speaker: '負責人 阿明組長',
                          portrait: 'lead',
                          text: '不過這份 NDA 只涵蓋「階段進度會議用的兩張核准摘要圖」，接收對象限星海科技專案團隊（蘇小姐），不包含原始量測數據和製程筆記，也未授權轉傳給協力廠商。',
                          text_en: 'However, this NDA only covers "2 approved meeting summary figures" for the Starlight Tech project team (Ms. Su). It excludes raw measurements and process notes, and does not authorize forwarding to subcontractors.'
                        },
                        {
                          speaker: '負責人 阿明組長',
                          portrait: 'lead',
                          text: '分享連結時記得設成「指定收件人唯讀」，避免連結外流被非授權對象開啟。你也可以在電腦的「NDA 合約清單」複習各廠商狀態；若要確認核准版圖檔在哪，記得去實驗區問阿文！',
                          text_en: 'When sharing links, remember to set "Designated Recipient Read-only" so unauthorized parties cannot open it. You can also review partner statuses in the PC NDA Registry; to locate the approved figures, ask A-Wen in the lab!'
                        }
                      ]);
                    }
                  },
                  {
                    label: '開會比較急，先寄檔案過去，NDA 下週再補簽就好',
                    label_en: 'The meeting is urgent, send files first and sign the NDA next week',
                    onSelect: () => {
                      window.BS.Audio.alert();
                      window.BS.UI.startDialogue([
                        {
                          speaker: '負責人 阿明組長',
                          portrait: 'lead',
                          text: '千萬不行喔！資料一旦先送出去，在沒有事前簽署 NDA 的情況下就容易喪失營業秘密的保護基礎。就算開會再趕，確認不到有效 NDA 前也只能先回覆確認中、絕不能先寄機密資料！再想一次看看？',
                          text_en: 'Absolutely not! Once data is disclosed without a prior NDA, the legal foundation for trade secret protection is easily lost. No matter how urgent, until an active NDA is verified, only reply "verifying"—never send confidential data! Think again.'
                        }
                      ], () => handleCh1Lead(state));
                    }
                  }
                ]
              }
            ]);
          }
        });
      } else {
        choices.push({
          label: '再次確認星海科技 NDA-CS-2026 的重點',
          label_en: 'Re-confirm key points of Starlight Tech NDA-CS-2026',
          onSelect: () => {
            window.BS.UI.startDialogue([
              {
                speaker: '負責人 阿明組長',
                portrait: 'lead',
                text: state.clues.ndaCheckedInSystem
                  ? '聽說你已經先在電腦查核過 NDA 合約清單了，很棒！重點再記一次：確認已簽署且在效期內、只給會議所需的兩張核准圖、設定限蘇小姐唯讀檢視。'
                  : '重點三個：確認已簽署有效 NDA（NDA-CS-2026 效期至 2027 年底）、只給會議所需的兩張核准圖、設定限星海科技蘇小姐唯讀檢視。',
                text_en: state.clues.ndaCheckedInSystem
                  ? 'I heard you checked the NDA Registry on the PC already, great! Remember the 3 keys: verify active within validity, share only 2 approved meeting figures, and restrict access to Ms. Su (read-only).'
                  : 'Three key rules: verify active NDA signed (NDA-CS-2026 valid until end of 2027), provide only 2 approved meeting figures, and restrict access to Ms. Su (read-only).'
              }
            ]);
          }
        });
      }

      choices.push({
        label: '詢問訪客拍照的注意事項',
        label_en: 'Inquire about precautions for visitor photography',
        onSelect: () => {
          window.BS.UI.startDialogue([
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '陳先生今天預約參訪，接待處有登記簿。最單純的方式是在訪客入口指定角度拍形象牆；若真的要陪同進實驗區拍照，千萬要先巡過白板、螢幕跟樣品架標籤！',
              text_en: 'Mr. Chen booked a tour today, registered at reception. The cleanest approach is photographing the logo wall at the approved entrance angle. If escorting into the lab to shoot, make sure to inspect whiteboard, screens, and sample labels first!'
            }
          ]);
        }
      });

      if (state.visitor.status === 'done_lab_leaked') {
        choices.push({
          label: '回報：剛才訪客在實驗區拍照時拍進了敏感資訊',
          label_en: 'Report: The visitor captured sensitive information while taking photos in the lab',
          onSelect: () => {
            window.BS.UI.startDialogue([
              {
                speaker: '負責人 阿明組長',
                portrait: 'lead',
                text: `感謝你主動告知！拍進「${state.visitor.leakedItems.join('、')}」確實有外洩疑慮，我會立刻聯絡陳先生說明並請對方協助刪除原圖。記得把這件事寫進交班紀錄喔。`,
                text_en: `Thank you for taking the initiative to report! Capturing "${state.visitor.leakedItems.map(window.BS.State.getLabItemEnglishLabel).join(', ')}" indeed poses leak risks. I will contact Mr. Chen right away to explain and request deleting the original photo. Be sure to note this in the handover notes.`
              }
            ]);
          }
        });
      }

      choices.push({ label: '先忙別的事', label_en: 'Attend to other tasks for now', onSelect: () => {} });

      window.BS.UI.startDialogue([
        {
          speaker: '負責人 阿明組長',
          portrait: 'lead',
          text: e.reportedToLead
            ? '異常通報我已經立案追蹤了。辛苦你及早回報，其他值班任務處理完就可以交班囉。'
            : '小安，快四點了，合作方的信和入口的訪客都還順利嗎？有要確認的隨時問我。',
          text_en: e.reportedToLead
            ? 'The incident report is formally logged for tracking. Thank you for reporting promptly; once remaining duty tasks are done, you may hand over.'
            : 'Xiao-An, it\'s almost 4:00 PM. How are the partner email and entrance visitor coming along? Feel free to ask if you need to confirm anything.',
          choices
        }
      ]);
    }

    function handleCh1Colleague(state) {
      if (!state.clues.meetingVersion) {
        window.BS.UI.startDialogue([
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '嗨小安！你是在找星海科技四點開會要用的圖嗎？',
            text_en: 'Hi Xiao-An! Are you looking for the charts for the 4:00 PM meeting with Starlight Tech?'
          },
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '幸好你有先來問！原本的 StarSky_TestData 資料夾裡還塞著原始量測數據（RAW）和我寫到一半的製程筆記草稿，千萬別整個資料夾直接丟出去！',
            text_en: 'Good thing you asked first! The original StarSky_TestData folder contains raw measurements (RAW) and my draft process notes. Never send that entire folder out!'
          },
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '我剛剛已經把核准可以對外給的兩張圖獨立整理成「StarSky_會議用摘要圖_v2」放在系統裡了。你回電腦重看就會看到這個選項！',
            text_en: 'I have compiled the two approved charts into "StarSky_MeetingSummary_v2" in the system. Check your PC again and you will see this option!'
          },
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '對了，如果等一下有訪客要進實驗區拍照，白板上我剛寫的配方參數跟那台量測螢幕都還沒關，記得先處理一下喔！',
            text_en: 'By the way, if visitors come into the lab to take photos, the formula parameters on the whiteboard and the measurement screen are still exposed. Remember to clear them first!'
          }
        ], () => {
          state.clues.meetingVersion = true;
          ctx.advanceTime(3);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.showToast('✅ 已解鎖新選項：電腦可選擇「僅會議用兩張圖（已核准版）」', false, 3600);
        });
      } else {
        const exposed = window.BS.State.getExposedLabItems(state);
        window.BS.UI.startDialogue([
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: exposed.length > 0
              ? `會議用兩張圖已經放好在電腦裡了（StarSky_會議用摘要圖_v2）。對了，實驗區裡還有「${exposed.join('、')}」露在外面，有訪客進來拍照記得先遮蔽或收妥！`
              : '會議用兩張圖已經放好在電腦裡了，實驗區的白板、螢幕和樣品也都收得很乾淨，專業喔！',
            text_en: exposed.length > 0
              ? `The 2 meeting charts are ready on the PC (StarSky_MeetingSummary_v2). By the way, "${exposed.map(window.BS.State.getLabItemEnglishLabel).join(', ')}" are still exposed in the lab—be sure to shield or store them before visitors shoot photos!`
              : 'The 2 meeting charts are ready on the PC, and the whiteboard, screens, and samples are all cleared—very professional!'
          }
        ]);
      }
    }

    function handleCh1Whiteboard(state) {
      if (state.labItems.whiteboard) {
        window.BS.UI.startDialogue([
          {
            speaker: '實驗白板',
            portrait: 'whiteboard',
            text: '白板已經擦拭乾淨並確認重要參數已另存於電子實驗紀錄，就算拍照也不會外洩機密。',
            text_en: 'The whiteboard is wiped clean and critical parameters are saved in electronic lab records. Taking photos here will not leak secrets.'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '實驗白板',
          portrait: 'whiteboard',
          text: '白板上寫著星空計畫最新的「配方比例 14.2%、退火溫度 380°C/4h」和結構草圖。若訪客在實驗區拍照，這些資訊會清清楚楚入鏡。',
          text_en: 'The whiteboard shows the StarSky Project\'s latest "Formula ratio 14.2%, annealing temp 380°C/4h" and structural sketches. If visitors take photos in the lab, this sensitive data will be captured clearly.',
          choices: [
            {
              label: '確認阿文已留存紀錄後，擦拭／遮蔽白板上的機密參數',
              label_en: 'Verify A-Wen recorded data, then erase/shield secret parameters on whiteboard',
              onSelect: () => {
                state.labItems.whiteboard = true;
                ctx.advanceTime(1);
                ctx.refreshHUD();
                window.BS.Audio.success();
                window.BS.UI.startDialogue([
                  {
                    speaker: '小安',
                    portrait: 'player',
                    text: '跟阿文點頭確認數據都進紀錄簿了，我把白板擦乾淨。這樣就不怕被拍到了！',
                    text_en: 'A-Wen nodded to confirm the data is logged in the notebook. I wiped the whiteboard clean—no worries about photos now!'
                  }
                ]);
              }
            },
            {
              label: '先保持原樣',
              label_en: 'Keep as is',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh1Monitor(state) {
      if (state.labItems.monitor) {
        window.BS.UI.startDialogue([
          {
            speaker: '實驗室螢幕',
            portrait: 'monitor',
            text: '螢幕已鎖定為保護畫面，看不到任何量測曲線與檔名。',
            text_en: 'The screen is locked with a screensaver; no measurement curves or filenames are visible.'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '實驗室螢幕',
          portrait: 'monitor',
          text: '量測電腦的螢幕正開著未去識別化的「RAW_DATA.csv」原始量測曲線，視窗標題還顯示著計畫代號。',
          text_en: 'The measurement PC monitor displays unmasked "RAW_DATA.csv" raw curves, with the project code visible in the window title.',
          choices: [
            {
              label: '鎖定電腦螢幕（Win+L / 切換待機畫面）',
              label_en: 'Lock computer screen (Win+L / standby)',
              onSelect: () => {
                state.labItems.monitor = true;
                ctx.advanceTime(1);
                ctx.refreshHUD();
                window.BS.Audio.success();
                window.BS.UI.startDialogue([
                  {
                    speaker: '小安',
                    portrait: 'player',
                    text: '先把量測螢幕鎖定畫面，既不會中斷背景紀錄，也不怕鏡頭掃到原始數據。',
                    text_en: 'Locked the screen so background logging continues safely without exposing raw curves to any camera.'
                  }
                ]);
              }
            },
            {
              label: '先不操作',
              label_en: 'Cancel',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh1Samples(state) {
      if (state.labItems.samples) {
        window.BS.UI.startDialogue([
          {
            speaker: '樣品架與標籤',
            portrait: 'samples',
            text: '樣品已經整齊收進不透明的防塵保管箱中，外部看不到任何配方代碼標籤。',
            text_en: 'Samples are stored neatly in opaque dustproof boxes; no formula code labels are visible externally.'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '樣品架與標籤',
          portrait: 'samples',
          text: '實驗桌上排著三支未收妥的樣品管，白色標籤朝外清楚寫著批次與配方代號（CS-B4 / CS-B5 / CS-B6）。',
          text_en: 'Three uncollected sample tubes sit on the lab bench, their white labels clearly displaying batch and formula codes (CS-B4 / CS-B5 / CS-B6).',
          choices: [
            {
              label: '將樣品收妥至不透明樣品盒／遮蔽標籤',
              label_en: 'Store samples in opaque box / shield labels',
              onSelect: () => {
                state.labItems.samples = true;
                ctx.advanceTime(1);
                ctx.refreshHUD();
                window.BS.Audio.success();
                window.BS.UI.startDialogue([
                  {
                    speaker: '小安',
                    portrait: 'player',
                    text: '把樣品收進專屬的不透明保管盒蓋好。標籤細節最容易被忽略，幸好有檢查到！',
                    text_en: 'Stored samples in the dedicated opaque box with the lid closed. Label details are easily overlooked—glad I caught it!'
                  }
                ]);
              }
            },
            {
              label: '先放著不管',
              label_en: 'Leave it for now',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh1Reception(state) {
      state.clues.visitorLog = true;
      ctx.refreshHUD();
      window.BS.Audio.select();
      window.BS.UI.startDialogue([
        {
          speaker: '1F 大門接待櫃台（登記簿）',
          speaker_en: '1F Main Reception Desk (Logbook)',
          portrait: 'reception',
          text: '【今日預約登記】\n來訪人員：陳先生（外校參訪來賓）｜時間：15:30\n實務須知：訪客參訪前，須先上中心官網填寫線上「保密切結書」表單完成登記。\n核准活動範圍：1F 大門大廳形象牆拍照留念；若須上 2F 實驗區參觀拍照，須確認已完成官網保密切結書填報，由值班人員全程陪同，且拍攝前須確認畫面無未遮蔽之研究資訊。',
          text_en: '[Today\'s Visitor Registry]\nVisitor: Mr. Chen (Academic Guest) | Time: 15:30\nPractice Note: Visitors must first fill out the online Confidentiality Pledge form on the Center\'s official website.\nApproved Scope: Commemorative photo at 1F Lobby Logo Wall; if visiting 2F lab, confirm the Center website Confidentiality Pledge form is submitted, escort continuously by duty staff, and verify no unshielded research info is in view.'
        }
      ]);
    }

    function handleCh1Visitor(state) {
      const v = state.visitor;

      if (v.status === 'done_entrance' || v.status === 'done_lab_clean' || v.status === 'done_lab_leaked') {
        window.BS.UI.startDialogue([
          {
            speaker: '訪客 陳先生',
            portrait: 'visitor',
            text: v.status === 'done_lab_leaked'
              ? '照片拍得很清楚，連後面螢幕跟白板都很有實驗室氣氛！謝謝你的招待，我準備回去整理報告了。'
              : '剛剛那張照片構圖很棒，謝謝你這麼細心引導！不打擾你們下班，我先離開囉。',
            text_en: v.status === 'done_lab_leaked'
              ? 'The photo came out so sharp—the background screens and whiteboards add great lab atmosphere! Thank you, I am heading back to compile my report.'
              : 'The photo framing earlier was fantastic, thank you for guiding me so thoughtfully! I will not hold you up from clocking out—heading out now.'
          }
        ]);
        return;
      }

      if (v.status === 'in_lab') {
        const exposed = window.BS.State.getExposedLabItems(state);
        window.BS.UI.startDialogue([
          {
            speaker: '訪客 陳先生',
            portrait: 'visitor',
            text: exposed.length > 0
              ? '我準備好隨時可以拍了，不過好像還有一些資料沒收好？要再看一下取景預覽，還是改回入口拍呢？'
              : '看你都整理得乾乾淨淨了！那我們現在來看看相機取景畫面、按下快門吧？',
            text_en: exposed.length > 0
              ? 'I am ready to shoot anytime, but it looks like some materials are still exposed? Would you like to check the viewfinder preview again, or switch back to the entrance?'
              : 'Everything is cleaned up so neatly! Shall we look at the viewfinder framing now and press the shutter?',
            choices: [
              {
                label: '查看實驗區相機取景預覽',
                label_en: 'Check 2F lab camera framing preview',
                onSelect: () => launchCh1Camera(state, 'lab')
              },
              {
                label: '改帶陳先生回 1F 大門形象牆指定角度拍攝',
                label_en: 'Redirect Mr. Chen to approved photo angle at 1F Logo Wall',
                onSelect: () => {
                  v.pausedAndFixed = true;
                  ctx.moveNpcTo('npc_visitor', 1, 7, 11, 'up');
                  ctx.transitionToFloor(1, 7, 12, 'up', () => launchCh1Camera(state, 'entrance'));
                }
              },
              { label: '再給我一分鐘整理現場', label_en: 'Give me one minute to clear sensitive data from the room', onSelect: () => {} }
            ]
          }
        ]);
        return;
      }

      const choices = [];
      if (!state.clues.visitorNdaForm) {
        choices.push({
          label: '📝 提醒陳先生先上中心官網填寫線上「保密切結書」表單',
          label_en: '📝 Remind Mr. Chen to fill out the online Confidentiality Pledge form on the Center website',
          onSelect: () => {
            state.clues.visitorNdaForm = true;
            ctx.advanceTime(1);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.startDialogue([
              {
                speaker: '小安',
                portrait: 'player',
                text: '陳先生您好！依本中心實務規定，訪客參訪前須先上中心官網填寫線上「保密切結書」表單，請問您已經填寫送出了嗎？',
                text_en: 'Hello Mr. Chen! Per Center policy, visitors must first complete the online Confidentiality Pledge form on the Center\'s official website before visiting. Have you submitted it yet?'
              },
              {
                speaker: '訪客 陳先生',
                portrait: 'visitor',
                text: '謝謝提醒！我剛才已經用手機上中心官網把線上保密切結書表單填寫送出、完成登記了！',
                text_en: 'Thanks for the reminder! I just filled out and submitted the online Confidentiality Pledge form on the Center\'s website from my phone!'
              }
            ], () => handleCh1Visitor(state));
          }
        });
      }

      if (!state.clues.visitorPurpose) {
        choices.push({
          label: '先問清楚拍照用途與預計公開範圍',
          label_en: 'Inquire photography purpose and intended public scope first',
          onSelect: () => {
            state.clues.visitorPurpose = true;
            ctx.advanceTime(1);
            ctx.refreshHUD();
            window.BS.UI.startDialogue([
              {
                speaker: '訪客 陳先生',
                portrait: 'visitor',
                text: '喔，這張照片是要放進我們單位這次的參訪紀錄報告，報告之後會貼在系上網頁公開分享喔！',
            text_en: 'Oh, this photo will be included in our visit summary report, which will be published on our department website!'
              },
              {
                speaker: '小安',
                portrait: 'player',
                text: '（會公開放在網頁上！那更不能讓 2F 實驗區裡還沒收好的研究資料入鏡。）',
            text_en: '(It will be published publicly on the web! All the more reason not to let unshielded 2F lab research appear in the frame.)'
              }
            ], () => handleCh1Visitor(state));
          }
        });
      }

      choices.push({
        label: '📸 引導在「1F 大廳形象牆指定角度」拍照（推薦・核准拍照區，無需整理實驗區）',
        label_en: '📸 Guide to photo at 1F Lobby Logo Wall (Recommended: Approved spot, no lab clean-up needed)',
        onSelect: () => launchCh1Camera(state, 'entrance')
      });

      choices.push({
        label: '⚠️ 陪同上「2F 實驗區」拍照（注意：須先至 2F 收妥白板／螢幕／樣品，否則會洩漏機密！）',
        label_en: '⚠️ Escort to 2F Lab (Caution: Must clear whiteboard, lock screens, and stow samples to avoid trade secret leaks!)',
        onSelect: () => {
          v.status = 'in_lab';
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.UI.startDialogue([
            {
              speaker: '小安',
              portrait: 'player',
              text: state.clues.visitorNdaForm
                ? '好的，剛剛已確認您完成中心官網的線上保密切結書填報。請跟我一起搭電梯上 2F、刷卡進入實驗區，並先讓我確認一下相機的取景預覽畫面。'
                : '好的，進實驗區前先提醒您記得上中心官網填寫線上「保密切結書」表單喔！確認完成後，請跟我搭電梯上 2F、刷卡進入實驗區，並讓我先確認相機的取景預覽畫面。',
              text_en: state.clues.visitorNdaForm
                ? 'Great, we confirmed your Center website Confidentiality Pledge form is submitted. Please take the elevator with me to 2F and badge into the lab, and let me check the camera viewfinder preview first.'
                : 'Sure—before entering the lab, please remember to submit the online Confidentiality Pledge form on the Center\'s official website! Once done, take the elevator with me to 2F and let me check the viewfinder preview first.'
            }
          ], () => {
            ctx.moveNpcTo('npc_visitor', 2, 9, 5, 'up');
            ctx.transitionToFloor(2, 8, 5, 'right', () => launchCh1Camera(state, 'lab'));
          });
        }
      });

      choices.push({
        label: '請陳先生在一樓櫃台稍等（先看登記簿或上樓巡視）',
        label_en: 'Ask Mr. Chen to wait at 1F reception (check logbook / inspect upstairs)',
        onSelect: () => {}
      });

      window.BS.UI.startDialogue([
        {
          speaker: '訪客 陳先生（1F 大門櫃台）',
          portrait: 'visitor',
          text: state.clues.visitorPurpose
            ? '照片會放進公開參訪報告裡。請問我們要在一樓大廳形象牆拍，還是可以上二樓實驗區拍一張呢？'
            : '你好！我是預約三點半參訪的陳先生，剛在一樓大門櫃台報到，想拍一張實驗室的照片當參訪紀錄，請問可以上二樓實驗區拍嗎？',
            text_en: state.clues.visitorPurpose
            ? 'The photo will be included in a public visit report. Should we shoot at the 1F Lobby Logo Wall, or may we take one upstairs in the 2F lab?'
            : 'Hello! I am Mr. Chen, scheduled for a 3:30 PM visit. I just checked in at 1F reception and would like a photo for our visit record. May we go to the 2F lab to take one?',
          choices
        }
      ]);
    }

    function launchCh1Camera(state, mode) {
      window.BS.UI.openCameraModal(state, mode, {
        onPauseToFix() {
          state.visitor.pausedAndFixed = true;
          state.visitor.status = 'in_lab';
          ctx.refreshHUD();
          window.BS.UI.startDialogue([
            {
              speaker: '小安',
              portrait: 'player',
              text: '陳先生不好意思，先暫停一下下！背景拍到正在進行中的研究資料，我先去把 2F 實驗區的白板、螢幕跟樣品標籤收妥，整理好馬上幫您拍！',
            text_en: 'Excuse me Mr. Chen, let\'s pause for a moment! Ongoing research data was captured in the background. Let me clear the whiteboard, screens, and sample labels in 2F lab, and I\'ll photograph you right after!'
            },
            {
              speaker: '訪客 陳先生',
              portrait: 'visitor',
              text: '沒問題，保密最重要！我在 2F 實驗區門口這裡等您，整理好再叫我。',
            text_en: 'No problem at all—confidentiality comes first! I\'ll wait here by the 2F lab door, let me know once it\'s ready.'
            }
          ]);
        },

        onSwitchToEntrance() {
          state.visitor.pausedAndFixed = true;
          ctx.refreshHUD();
          window.BS.UI.startDialogue([
            {
              speaker: '小安',
              portrait: 'player',
              text: '陳先生，2F 實驗區裡面目前還有未收妥的研究資料，我們改回 1F 大廳的形象牆指定角度拍，光線跟招牌也更好看喔！',
            text_en: 'Mr. Chen, sensitive research data in the 2F lab is currently being handled. Let\'s take photos at the approved angle by the 1F Lobby Logo Wall instead—the lighting and logo look much better there too!'
            }
          ], () => {
            ctx.moveNpcTo('npc_visitor', 1, 7, 11, 'up');
            ctx.transitionToFloor(1, 7, 12, 'up', () => launchCh1Camera(state, 'entrance'));
          });
        },

        onShoot(shootMode, leakedItems) {
          ctx.advanceTime(3);
          if (shootMode === 'entrance') {
            state.visitor.status = 'done_entrance';
            state.visitor.photoSpot = '1F 大廳形象牆（核准角度）';
            state.visitor.leakedItems = [];
            ctx.moveNpcTo('npc_visitor', 1, 7, 11, 'up');
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.startDialogue([
              {
                speaker: '訪客 陳先生',
                portrait: 'visitor',
                text: '喀嚓！這張 1F 大廳形象牆拍起來很專業耶，完全符合我們的參訪紀錄需求，謝謝你！',
            text_en: 'Snap! This shot at the 1F Lobby Logo Wall looks very professional and fits our visit documentation perfectly. Thank you!'
              }
            ]);
          } else if (leakedItems.length === 0) {
            state.visitor.status = 'done_lab_clean';
            state.visitor.photoSpot = '2F 實驗區（全程陪同並完成清場）';
            state.visitor.leakedItems = [];
            ctx.moveNpcTo('npc_visitor', 1, 7, 11, 'up');
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.startDialogue([
              {
                speaker: '訪客 陳先生',
                portrait: 'visitor',
                text: '喀嚓！畫面既看得出實驗室環境，又完全保護了研究機密。謝謝你細心陪同，我先搭電梯回 1F 大廳準備離開囉！',
            text_en: 'Snap! The shot captures the lab environment while completely safeguarding research secrets. Thank you for your careful escort—I will take the elevator back to 1F to depart!'
              }
            ]);
          } else {
            state.visitor.status = 'done_lab_leaked';
            state.visitor.photoSpot = '2F 實驗區（未完成清場）';
            state.visitor.leakedItems = leakedItems.slice();
            ctx.moveNpcTo('npc_visitor', 1, 7, 11, 'up');
            ctx.refreshHUD();
            window.BS.Audio.alert();
            window.BS.UI.showToast(`⚠ 注意：照片已拍入「${leakedItems.join('、')}」！`, true, 4500);
            window.BS.UI.startDialogue([
              {
                speaker: '小安',
                portrait: 'player',
                text: `喀嚓……慘了，陳先生下樓離開了，但放大剛才的預覽，背景真的把「${leakedItems.join('、')}」都拍進去了……待會一定要記錄在交班並告訴阿明組長。`,
                text_en: `Snap... Oh no, Mr. Chen has headed downstairs and left, but zooming in on the preview, the background clearly captured "${leakedItems.map(window.BS.State.getLabItemEnglishLabel).join(', ')}"... I must record this in the handover notes and notify Team Lead A-Ming.`
              }
            ]);
          }
        }
      });
    }

    function handleCh1DutyDesk(state) {
      if (state.handoverDone) {
        window.BS.UI.startDialogue([
          {
            speaker: '值班桌（交班紀錄簿）',
            portrait: 'desk',
            text: '第一章已經完成交班！要重新檢視交班紀錄，還是再玩一次嘗試不同路線呢？',
            text_en: 'Chapter 1 Handover Complete! Would you like to review the Handover Notes or replay to try different routes?',
            choices: [
              {
                label: '🏆 重新檢視通關畫面與交班紀錄',
                label_en: '🏆 Review Clear Screen & Handover Notes',
                onSelect: () => {
                  const result = window.BS.State.evaluateHandover(state);
                  window.BS.UI.openClearScreen(result, {
                    onReplay: () => ctx.restartChapter(),
                    onReturnMenu: () => ctx.returnToMenu(),
                    onStartChapter: (ch) => ctx.startChapter(ch)
                  });
                }
              },
              {
                label: '🔄 再玩一次第一章（挑戰其他結局）',
                label_en: '🔄 Replay Chapter 1 (Try other endings)',
                onSelect: () => ctx.restartChapter()
              },
              {
                label: '🏠 返回章節選單',
                label_en: '🏠 Return to Title Menu',
                onSelect: () => ctx.returnToMenu()
              },
              { label: '先取消', label_en: 'Cancel', onSelect: () => {} }
            ]
          }
        ]);
        return;
      }

      const ready = window.BS.State.canHandover(state);
      if (!ready) {
        const missing = [];
        if (state.email.status === 'unread' || state.email.status === 'read' || state.email.status === 'holding') {
          missing.push('合作方來信還沒完成分享');
        }
        if (!window.BS.State.isVisitorResolved(state)) {
          missing.push('訪客陳先生還在等候拍照');
        }
        window.BS.UI.startDialogue([
          {
            speaker: '值班桌（交班紀錄簿）',
            portrait: 'desk',
            text: `現在還不能交班下班喔！還有待處理事項：\n• ${missing.join('\n• ')}\n\n先完成這兩件事再回來填寫交班紀錄吧！（按下方 SELECT 鍵或 Tab 可隨時查看筆記與進度）`,
            text_en: `You cannot hand over and clock out yet! Remaining tasks:\n• ${missing.map(m => m === '合作方來信還沒完成分享' ? 'Partner email file sharing pending' : m === '訪客陳先生還在等候拍照' ? 'Visitor Mr. Chen waiting for photography' : m).join('\n• ')}\n\nComplete these two tasks before returning to fill out handover notes! (Press SELECT or Tab to review notes & progress anytime)`
          }
        ]);
        return;
      }

      const urgentPending = state.email.misshared && (!state.email.linkRevoked || !state.email.reportedToLead);

      window.BS.UI.startDialogue([
        {
          speaker: '值班桌（交班紀錄簿）',
          portrait: 'desk',
          text: urgentPending
            ? '⚠ 警告：合作方誤分享事件還沒完成停權與通報！確定現在就要直接交班下班嗎？'
            : '兩件值班任務都處理完畢了！要現在填寫交班紀錄、查看今日結果並下班嗎？',
          text_en: urgentPending
            ? '⚠ Warning: The partner mis-share incident has not been revoked or reported! Are you sure you want to hand over and clock out now?'
            : 'Both duty tasks have been resolved! Would you like to fill out handover notes, view results, and clock out now?',
          choices: [
            {
              label: urgentPending ? '不管了，直接交班下班（將觸發風險結局）' : '✍ 填寫交班紀錄並下班',
              label_en: urgentPending ? 'Never mind, hand over directly (Triggers Risk Ending)' : '✍ Fill in handover log & clock out',
              onSelect: () => {
                state.handoverDone = true;
                state.timeMinutes = Math.max(state.timeMinutes, 16 * 60);
                ctx.refreshHUD();
                const result = window.BS.State.evaluateHandover(state);
                if (window.BS.Analytics) {
                  window.BS.Analytics.trackChapterComplete(state);
                }
                if (result.ending.id === 'alarm_handover') {
                  window.BS.Audio.alert();
                } else {
                  window.BS.Audio.fanfare();
                }
                window.BS.UI.openClearScreen(result, {
                  onReplay: () => ctx.restartChapter(),
                  onReturnMenu: () => ctx.returnToMenu(),
                  onStartChapter: (ch) => ctx.startChapter(ch)
                });
              }
            },
            {
              label: urgentPending ? '先回去把公開連結停權並通報阿明組長' : '再在實驗室繞一下',
              label_en: urgentPending ? 'Go back to revoke public link and report to A-Ming first' : 'Look around the lab a bit more',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    // =========================================================================
    // CHAPTER 2: 投稿前一晚
    // =========================================================================
    function playCh2Intro() {
      window.BS.UI.startDialogue([
        {
          speaker: '同事 阿文（辦公區門口）',
          speaker_en: 'Colleague: A-Wen (Office Entrance)',
          portrait: 'colleague',
          text: '小安，太好了你還沒走！我正在趕明天研討會要用的海報。\n「我把上次合作會議的圖放進海報了。今晚要交，你可以幫我看一下嗎？」',
          text_en: 'Xiao-An, so glad you are still here! I am rushing tomorrow\'s symposium poster.\n"I included charts from our last partner meeting. Deadline is tonight—could you review it with me?"'
        },
        {
          speaker: '同事 阿文',
          speaker_en: 'Colleague: A-Wen',
          portrait: 'colleague',
          text: '海報草稿我已經存到辦公區電腦裡了。我先回實驗區整理手邊的圖檔，如果有圖片需要確認來源或換圖，再過來實驗區找我！',
          text_en: 'I saved the draft on the office PC. I will be in the lab organizing figures. If any figure needs source verification or replacement, come find me!'
        },
        {
          speaker: '小安',
          speaker_en: 'Xiao-An',
          portrait: 'player',
          text: '晚上六點了，公開研討會海報可不能馬虎。阿文已經先回 2F 量測實驗區了，我先去辦公區電腦看看草稿有三張什麼圖，再找實驗區的阿文和辦公區的阿明組長確認！',
          text_en: 'It\'s 6:00 PM. A public symposium poster must be handled carefully. A-Wen just headed back to the 2F Measurement Lab—let\'s inspect the 3 draft figures at the office PC, then consult A-Wen in the lab and Team Lead A-Ming!'
        }
      ], () => {
        // Move 阿文 back to his 2F Lab bench so player walks to 2F 實驗區的阿文 for clues
        ctx.moveNpcTo('npc_colleague', 2, 10, 4, 'left');
        ctx.refreshHUD();
      });
    }

    function interactCh2(state, target) {
      switch (target.id) {
        case 'pc':
          handleCh2Computer(state);
          break;
        case 'duty_desk':
          handleCh2DutyDesk(state);
          break;
        case 'npc_lead':
          handleCh2Lead(state);
          break;
        case 'npc_colleague':
          handleCh2Colleague(state);
          break;
        case 'whiteboard':
          window.BS.UI.startDialogue([
            {
              speaker: '實驗白板',
              portrait: 'whiteboard',
              text: '今晚的白板已經擦乾淨了。目前最重要的是確認辦公區電腦裡那份研討會海報草稿，別把不該公開的圖片交出去！',
              text_en: 'Tonight\'s whiteboard is wiped clean. The priority is reviewing the symposium poster draft on the office PC—ensure no unapproved figures are shared!'
            }
          ]);
          break;
        case 'monitor':
          window.BS.UI.startDialogue([
            {
              speaker: '實驗室螢幕',
              portrait: 'monitor',
              text: '實驗室的量測電腦處於待機鎖定狀態。海報草稿檔案放在辦公區的電腦上，阿文人也在實驗區旁邊。',
              text_en: 'The lab measurement PC is locked on standby. The poster draft file is on the office PC, and A-Wen is next to the lab.'
            }
          ]);
          break;
        case 'samples':
          window.BS.UI.startDialogue([
            {
              speaker: '樣品保管箱',
              portrait: 'samples',
              text: '樣品都已經收進不透明保管箱了。今晚的任務重點是審閱研討會海報草稿（辦公區電腦）、找阿文與阿明組長核對。',
              text_en: 'Samples are stored in opaque boxes. Tonight\'s focus is reviewing the poster draft (office PC) and consulting A-Wen and Team Lead A-Ming.'
            }
          ]);
          break;
        case 'reception':
          window.BS.UI.startDialogue([
            {
              speaker: '訪客接待處',
              portrait: 'reception',
              text: '晚上六點已過訪客時段，今日沒有外部訪客。回辦公區與實驗區處理研討會海報投稿吧！',
              text_en: '6:00 PM is past visiting hours; there are no external visitors today. Head to the office and lab to handle the poster submission!'
            }
          ]);
          break;
      }
    }

    function handleCh2Computer(state) {
      const c = state.ch2;
      if (!c.openedPoster) {
        c.openedPoster = true;
        ctx.advanceTime(2);
        ctx.refreshHUD();
      }

      window.BS.UI.openPosterModal(state, {
        onEditPoster(patch) {
          const prevCount = c.versions.length;
          const ver = window.BS.State.applyPosterEdit(state, patch);
          ctx.advanceTime(1);
          ctx.refreshHUD();
          if (ver.status === 'needs_reapproval' && c.versions.length > prevCount) {
            window.BS.UI.showToast(`⚠ 已建立新版本 ${ver.filename}（待重新確認），原核准版紀錄已保留！`, false, 4000);
          }
          return ver;
        },

        onSendForReview() {
          const res = window.BS.State.submitWorkingForReview(state);
          ctx.refreshHUD();
          return res;
        },

        onAfterSendForReview(ver) {
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.UI.startDialogue([
            {
              speaker: '辦公區電腦',
              portrait: 'poster',
              text: `已將「${ver.filename}」送出給阿明組長審閱！\n（圖一：設備配置示意保留／圖二：已替換為替代圖／圖三：已移除）`,
              text_en: `Submitted "${window.BS.State.getVersionDisplayFilename(ver, true)}" to Team Lead A-Ming for review!\n(Fig 1: Equipment Layout retained / Fig 2: Replaced with alternative / Fig 3: Removed)`
            },
            {
              speaker: '小安',
              portrait: 'player',
              text: '現在走過去找辦公區的阿明組長，請他正式確認核准這個版本吧！',
              text_en: 'Now head over to Team Lead A-Ming in the office area to request his formal approval for this version!'
            }
          ]);
        },

        onDeferSubmission() {
          const wv = window.BS.State.getWorkingVersion(state);
          const reasons = [];
          if (wv.slots.fig2 === 'orig') {
            reasons.push(
              c.clues.wenExplainedFig2
                ? '圖二「合作方量測圖」（曾用於合作會議，是否可用於公開海報尚待確認）'
                : '圖二「合作方量測圖」（來源與公開授權尚待確認）'
            );
          }
          if (wv.slots.fig3 === 'orig') {
            reasons.push('圖三「測試條件與結果摘要」（涉及尚待確認的專利申請安排與公開時點）');
          }
          if (reasons.length === 0) {
            reasons.push('目前海報版本尚未取得阿明組長正式確認核准，決定先暫緩上傳');
          }
          c.deferredReasons = reasons;
          c.deferredNextStep =
            '與阿文及阿明組長確認合作約定公開條款與專利申請安排，改用核准圖檔並完成正式版本核准後再提交。';
          c.outcome = 'deferred';
          ctx.advanceTime(3);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.startDialogue([
            {
              speaker: '辦公區電腦',
              portrait: 'poster',
              text: `已選擇「暫緩上傳」並留存紀錄。\n待確認項目：\n• ${reasons.join('\n• ')}`,
              text_en: `Selected "Defer Submission" and saved records.\nPending confirmation items:\n• ${reasons.map(r => r.includes('圖二') ? 'Figure 2 Partner Data (usage on public poster unconfirmed)' : r.includes('圖三') ? 'Figure 3 Test Conditions & Results (patent filing timing unconfirmed)' : 'Current poster version not yet formally approved by Team Lead A-Ming').join('\n• ')}`
            },
            {
              speaker: '小安',
              portrait: 'player',
              text: '在還沒確認清楚公開授權跟專利安排之前，先暫緩投稿比較穩妥。回值班桌把原因與下一步寫進交班紀錄吧！',
              text_en: 'Deferring submission is safer until public authorizations and patent arrangements are settled. Head to the duty desk to write the reasons and next steps into the handover notes!'
            }
          ]);
        },

        onSubmitVersion(verId) {
          const ver = window.BS.State.getVersionById(state, verId);
          if (!ver) return;
          ctx.advanceTime(4);
          c.submittedVersionId = ver.id;
          c.submittedFilename = ver.filename;
          c.submittedTimeStr = window.BS.State.formatClock(state.timeMinutes);

          if (ver.status === 'approved') {
            c.outcome = 'submitted_approved';
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.startDialogue([
              {
                speaker: '研討會投稿系統（模擬）',
                portrait: 'poster',
                text: `✅ 上傳成功！已提交「${ver.filename}」（核准狀態：阿明組長於 ${ver.approvedAt} 確認核准）。\n系統已回傳收件編號與版本雜湊紀錄。`,
                text_en: `✅ Upload successful! Submitted "${window.BS.State.getVersionDisplayFilename(ver, true)}" (Approval status: Approved by Team Lead A-Ming at ${ver.approvedAt}).\nSystem returned receipt ID and version hash record.`
              },
              {
                speaker: '小安',
                portrait: 'player',
                text: '核對過檔名與核准狀態再按送出，心裡踏實多了！去值班桌填寫交班紀錄就能安心下班囉。',
                text_en: 'Verifying the filename and approval status before sending gives great peace of mind! Head to the duty desk to complete the handover notes and clock out.'
              }
            ]);
          } else {
            // Mis-upload old or unapproved version!
            c.outcome = 'misuploaded';
            c.misuploaded = true;
            c.misuploadTimeStr = c.submittedTimeStr;
            ctx.refreshHUD();
            window.BS.Audio.alert();
            const meta = window.BS.State.getVersionStatusMeta(ver.status).text;
            window.BS.UI.showToast(`🚨 糟糕！誤傳了未核准檔案「${ver.filename}」！請立刻補救！`, true, 5000);
            window.BS.UI.startDialogue([
              {
                speaker: '研討會投稿系統（上傳回執）',
                portrait: 'alert',
                text: `⚠ 上傳完成回執顯示你提交的是「${ver.filename}」（狀態：${meta}）！\n內容摘要：${ver.summary}`,
                text_en: `⚠ Upload receipt indicates you submitted "${window.BS.State.getVersionDisplayFilename(ver, true)}" (Status: ${ver.status === 'approved' ? 'Approved' : 'Unapproved Draft'})!\nSummary: ${ver.id === 'v1' ? 'Original draft: Fig 2 partner data and Fig 3 patent data included.' : 'Unapproved draft version.'}`
              },
              {
                speaker: '小安',
                portrait: 'player',
                text: '糟了！！不小心選成還沒核准的版本上傳給主辦方了！\n現在馬上回電腦聯絡研討會主辦方提出撤換請求，並且立刻找辦公區的阿明組長回報！',
                text_en: 'Oh no!! I mistakenly picked an unapproved version to upload to the organizer!\nI must immediately return to the PC to submit a retraction request, and report to Team Lead A-Ming in the office!'
              }
            ]);
          }
        },

        onContactOrganizer() {
          c.contactedOrganizer = true;
          c.contactedOrganizerTimeStr = window.BS.State.formatClock(state.timeMinutes);
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.showToast('📨 已向主辦方提出撤換請求，公開狀態待確認！', false, 4200);
        }
      });
    }

    function handleCh2Colleague(state) {
      const c = state.ch2;

      if (!c.clues.wenExplainedFig2) {
        window.BS.UI.startDialogue([
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '小安，你看到海報草稿裡的圖二「合作方量測圖」了嗎？老實說，那張圖原本是上次跟星海科技開合作進度會議時用的比較圖。',
            text_en: 'Xiao-An, did you see Figure 2 "Partner Measurement Plot" in the poster draft? Honestly, that plot was a comparison figure from our last progress meeting with Starlight Tech.'
          },
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '我剛剛越想越不對勁——合作會議能看，不代表能直接放到對外公開的研討會海報上！',
            text_en: 'The more I thought about it, the more uneasy I felt—being suitable for a private partner meeting does NOT mean it can be published on a public symposium poster!'
          },
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '所以我趕快另外畫了一張不含合作方數據的「自研校準趨勢示意圖（替代圖）」，已經同步放到辦公區電腦的圖庫裡了！你現在回電腦就能替換圖二。',
            text_en: 'So I quickly drew an alternative "Self-Calibrated Trend Diagram (Replacement)" without partner data and placed it in the office PC gallery! You can replace Figure 2 there now.'
          },
          {
            speaker: '同事 阿文',
            portrait: 'colleague',
            text: '不過這張替代圖還是要連同整份海報一起給阿明組長確認喔！另外圖三「測試條件與結果摘要」好像牽涉到專利申請，建議你順便問一下辦公區的阿明組長！',
            text_en: 'However, this replacement figure and the poster draft still require Team Lead A-Ming\'s approval! Also, Figure 3 involves patent filings—ask Team Lead A-Ming about it too!'
          }
        ], () => {
          c.clues.wenExplainedFig2 = true;
          c.clues.hasReplacementFig2 = true;
          ctx.advanceTime(3);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.showToast('✅ 已掌握圖二來源（合作會議用），並於電腦解鎖「替換替代圖」！', false, 4000);
        });
        return;
      }

      const wv = window.BS.State.getWorkingVersion(state);
      let tip = '替代圖已經放進辦公區電腦了！換完圖二、也確認好圖三怎麼處理後，記得送交辦公區的阿明組長確認版本喔。';
      let tipEn = 'The replacement figure is in the office PC! After swapping Figure 2 and deciding on Figure 3, submit it to Team Lead A-Ming for version approval.';
      if (c.misuploaded) {
        tip = '聽說不小心傳錯舊版了！別緊張，先在電腦聯絡主辦方申請撤換，再趕快跟阿明組長回報，我們一起追蹤處理。';
        tipEn = 'I heard the old version was mistakenly submitted! Don\'t panic—contact the organizer from the PC to request a replacement, then report to Team Lead A-Ming so we can track it.';
      } else if (c.outcome === 'submitted_approved') {
        tip = '太感謝你幫忙把關了！核准版送出後，記得回值班桌寫一下交班紀錄就可以下班囉。';
        tipEn = 'Thank you so much for guarding our research! Once the approved version is sent, fill out the handover log at the duty desk to clock out.';
      } else if (c.outcome === 'deferred') {
        tip = '先暫緩投稿也完全沒問題，安全第一！明天我們再一起把合作約定和專利時程確認清楚。';
        tipEn = 'Postponing the submission is completely fine—safety first! Tomorrow we will clarify the partner agreements and patent timelines together.';
      } else if (wv.slots.fig2 === 'alt' && wv.slots.fig3 === 'removed') {
        tip = '我看你已經把圖二換成替代圖、圖三也移除了！接下來把這個版本送審給阿明組長確認，提交時記得核對檔名喔。';
        tipEn = 'I see you replaced Figure 2 with the alternative and removed Figure 3! Next, submit this version to Team Lead A-Ming for review, and verify the filename when submitting.';
      }

      window.BS.UI.startDialogue([
        {
          speaker: '同事 阿文',
          portrait: 'colleague',
          text: tip,
          text_en: tipEn
        }
      ]);
    }

    function handleCh2Lead(state) {
      const c = state.ch2;
      const choices = [];

      // Priority 1: Mis-upload Report
      if (c.misuploaded && !c.reportedToLead) {
        choices.push({
          label: `🚨 回報：不小心將未核准海報（${c.submittedFilename}）上傳給主辦方了！`,
          label_en: `🚨 Report: Accidentally uploaded unapproved poster (${window.BS.State.getVersionDisplayFilename(window.BS.State.getVersionById(state, c.submittedVersionId), true)}) to symposium organizer!`,
          onSelect: () => {
            c.reportedToLead = true;
            ctx.advanceTime(3);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.startDialogue([
              {
                speaker: '小安',
                portrait: 'player',
                text: `阿明組長，對不起！我剛才在 ${c.misuploadTimeStr || '18:15'} 上傳海報時，誤傳了未確認的「${c.submittedFilename}」。${
                  c.contactedOrganizer
                    ? '我已經立刻在電腦聯絡研討會主辦方提出撤換請求，目前顯示「公開狀態待確認」。'
                    : '我還沒聯絡主辦方，馬上來跟您回報！'
                }`,
                text_en: `Team Lead A-Ming, I am so sorry! At around ${c.misuploadTimeStr || '18:15'} while uploading the poster, I mistakenly submitted the unapproved file "${window.BS.State.getVersionDisplayFilename(window.BS.State.getVersionById(state, c.submittedVersionId), true)}". ${
                  c.contactedOrganizer
                    ? 'I immediately contacted the symposium organizer via the PC to request a retraction; it currently shows "Public status pending confirmation".'
                    : 'I have not contacted the organizer yet, and came straight to report to you!'
                }`
              },
              {
                speaker: '負責人 阿明組長',
                portrait: 'lead',
                text: c.contactedOrganizer
                  ? '你第一時間提出撤換又立刻回報，處置非常正確！在主辦方正式確認下架或替換之前，交班紀錄務必維持「公開狀態待確認」，我明天一早也會親自盯緊主辦方回覆。'
                  : '感謝你馬上來講！請立刻回辦公區電腦聯絡主辦方提出撤換請求，把「已提出撤換請求，公開狀態待確認」記進交班紀錄，我這邊同步啟動追蹤！',
                text_en: c.contactedOrganizer
                  ? 'Requesting retraction immediately and reporting without delay was absolutely the right move! Until the organizer formally confirms takedown or replacement, keep the handover notes as "Public status pending confirmation"; I will personally follow up with the organizer first thing tomorrow morning.'
                  : 'Thank you for coming to tell me immediately! Please go right back to the office PC to submit a retraction request to the organizer, document "Retraction requested, public status pending confirmation" in the handover notes, and I will initiate incident tracking on my end!'
              }
            ]);
          }
        });
      }

      // Priority 2: Approve Pending Review Version
      if (c.pendingReviewVersionId) {
        const pendingVer = window.BS.State.getVersionById(state, c.pendingReviewVersionId);
        if (pendingVer) {
          choices.push({
            label: `✅ 請阿明組長確認剛送審的海報版本（${pendingVer.filename}）`,
            label_en: `✅ Ask Team Lead A-Ming to approve submitted poster version (${window.BS.State.getVersionDisplayFilename(pendingVer, true)})`,
            onSelect: () => {
              const approved = window.BS.State.approvePendingVersion(state);
              c.clues.mingExplainedRules = true;
              c.clues.mingExplainedVersion = true;
              ctx.advanceTime(3);
              ctx.refreshHUD();
              window.BS.Audio.success();
              window.BS.UI.startDialogue([
                {
                  speaker: '負責人 阿明組長',
                  portrait: 'lead',
                  text: `我檢視過了：\n• 圖一「設備配置示意」：已確認可公開。\n• 圖二：已替換為阿文的自研校準趨勢示意圖，不含合作方機密數據。\n• 圖三「測試條件與結果摘要」：已從本次公開版移除。`,
                  text_en: `I have reviewed it:\n• Figure 1 "Equipment Layout": Confirmed safe for public release.\n• Figure 2: Replaced with A-Wen's alternative calibration trend chart, free of partner confidential data.\n• Figure 3 "Test Conditions & Result Summary": Excluded from this public release.`
                },
                {
                  speaker: '負責人 阿明組長',
                  portrait: 'lead',
                  text: `沒問題！我正式核准「${approved.filename}」。\n記住兩件事：第一，核准只綁定這個版本，之後若又再編輯會變成待重新確認的新版；第二，回電腦上傳時務必核對檔名，別不小心挑到舊的 v1 草稿喔！`,
                  text_en: `Looks good! I formally approve "${window.BS.State.getVersionDisplayFilename(approved, true)}".\nRemember two things: First, approval is bound strictly to this version; any further edits will generate a new unapproved draft. Second, when uploading at the PC, carefully verify the filename—don't accidentally pick the old v1 draft!`
                }
              ]);
            }
          });
        }
      }

      // Standard Clue Questions
      choices.push({
        label: '現在哪張圖能用？',
        label_en: 'Which figures are safe to use right now?',
        onSelect: () => {
          c.clues.mingExplainedRules = true;
          c.clues.mingExplainedVersion = true;
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.Audio.select();
          window.BS.UI.startDialogue([
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '我逐張跟你說明喔：\n① 圖一「設備配置示意」：已經確認可以公開，直接保留沒問題。\n② 圖二「合作方量測圖」：那上次是合作會議用的，還沒確認合作約定是否涵蓋公開海報，不能直接放上去！你可以找實驗區的阿文拿可送審的替代圖。',
              text_en: 'Let me explain each figure:\n① Figure 1 "Equipment Layout": Confirmed safe for public release; keeping it as-is is fine.\n② Figure 2 "Partner Measurement Chart": Used in a previous partner meeting; we have not confirmed if the agreement allows public symposium use, so it cannot be published directly! Ask A-Wen in the lab for an alternative chart.'
            },
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '③ 圖三「測試條件與結果摘要」：涉及尚待確認的專利申請安排，如果太早公開可能影響專利新穎性。今晚公開時點還沒辦法確定，請先把它從這次公開版本移除。',
              text_en: '③ Figure 3 "Test Conditions & Result Summary": Involves pending patent application arrangements; disclosing too early could jeopardize patent novelty. Since public timing cannot be settled tonight, please remove it from this release.'
            },
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '換好圖二、移除圖三後，在電腦送審，再來找我核准。核准後若有修改，要重新送審。投稿前記得核對檔名。',
              text_en: 'Replace Figure 2 and remove Figure 3, then submit the poster for review at the PC and come back to me for approval. Any later edits require a new review. Check the filename before uploading.'
            }
          ]);
        }
      });

      window.BS.UI.startDialogue([
        {
          speaker: '負責人 阿明組長',
          portrait: 'lead',
          text: c.misuploaded && c.reportedToLead
            ? '誤傳事件我已經記下來追蹤了。記得確認主辦方撤換請求送出，再回值班桌寫交班紀錄喔。'
            : '小安，聽阿文說今晚要交研討會海報。對外公開前一定要確認兩件事：合作資料是否授權公開，以及有沒有卡到專利申請安排！',
          text_en: c.misuploaded && c.reportedToLead
            ? 'The mis-upload incident is logged for tracking. Ensure the organizer retraction request is submitted, then return to the duty desk for handover notes.'
            : 'Xiao-An, A-Wen mentioned the symposium poster is due tonight. Before public release, verify two critical things: whether partner data is authorized for public disclosure, and whether patent application schedules are affected!',
          choices
        }
      ]);
    }

    function handleCh2DutyDesk(state) {
      const c = state.ch2;

      if (state.handoverDone) {
        window.BS.UI.startDialogue([
          {
            speaker: '值班桌（交班紀錄簿）',
            portrait: 'desk',
            text: '第二章已經完成交班！要重新檢視交班紀錄，還是再試一次其他路線呢？',
            text_en: 'Chapter 2 Handover Complete! Would you like to review the Handover Notes or try different routes?',
            choices: [
              {
                label: '🏆 重新檢視通關畫面與交班紀錄',
                label_en: '🏆 Review Clear Screen & Handover Notes',
                onSelect: () => {
                  const result = window.BS.State.evaluateChapter2Handover(state);
                  window.BS.UI.openClearScreen(result, {
                    onReplay: () => ctx.restartChapter(),
                    onReturnMenu: () => ctx.returnToMenu(),
                    onStartChapter: (ch) => ctx.startChapter(ch)
                  });
                }
              },
              {
                label: '🔄 再玩一次第二章',
                label_en: '🔄 Replay Chapter 2',
                onSelect: () => ctx.restartChapter()
              },
              {
                label: '🏠 返回章節選單',
                label_en: '🏠 Return to Title Menu',
                onSelect: () => ctx.returnToMenu()
              },
              { label: '先取消', label_en: 'Cancel', onSelect: () => {} }
            ]
          }
        ]);
        return;
      }

      if (c.outcome === 'in_progress') {
        window.BS.UI.startDialogue([
          {
            speaker: '值班桌（交班紀錄簿）',
            portrait: 'desk',
            text: '研討會海報尚未完成核准送審與提交喔！\n請先到辦公區電腦檢視海報草稿，並向實驗區阿文與阿明組長確認後完成送審與提交。',
            text_en: 'The symposium poster has not been approved and submitted yet!\nPlease inspect the draft at the PC, verify with A-Wen and Lead A-Ming, and submit the approved version.'
          }
        ]);
        return;
      }

      const unfinishedRemedy = c.misuploaded && (!c.contactedOrganizer || !c.reportedToLead);

      window.BS.UI.startDialogue([
        {
          speaker: '值班桌（交班紀錄簿）',
          portrait: 'desk',
          text: unfinishedRemedy
            ? '⚠ 注意：誤傳舊版海報的補救步驟還沒全部完成（聯絡主辦方／回報阿明組長）！確定現在就先填寫交班紀錄嗎？'
            : '海報投稿事項已處理告一段落。要現在填寫第二章交班紀錄嗎？',
          text_en: unfinishedRemedy
            ? '⚠ Warning: Remediation steps for mis-uploading the old poster are incomplete (contact organizer / report to Lead A-Ming)! Are you sure you want to fill out handover notes now?'
            : 'Symposium poster submission tasks are wrapped up. Do you want to fill out Chapter 2 handover notes now?',
          choices: [
            {
              label: unfinishedRemedy ? '✍ 仍先填寫交班紀錄（列出尚待處理事項）' : '✍ 填寫交班紀錄並檢視結果',
              label_en: unfinishedRemedy ? '✍ Fill in handover log first (Lists pending items)' : '✍ Fill in handover log & view results',
              onSelect: () => {
                state.handoverDone = true;
                state.timeMinutes = Math.max(state.timeMinutes, 18 * 60 + 25);
                ctx.refreshHUD();
                const result = window.BS.State.evaluateChapter2Handover(state);
                if (window.BS.Analytics) {
                  window.BS.Analytics.trackChapterComplete(state);
                }
                if (unfinishedRemedy) {
                  window.BS.Audio.alert();
                } else {
                  window.BS.Audio.fanfare();
                }
                window.BS.UI.openClearScreen(result, {
                  onReplay: () => ctx.restartChapter(),
                  onReturnMenu: () => ctx.returnToMenu(),
                  onStartChapter: (ch) => ctx.startChapter(ch)
                });
              }
            },
            {
              label: unfinishedRemedy ? '先回去補救（電腦聯絡主辦方／找阿明組長）' : '再在實驗室走走',
              label_en: unfinishedRemedy ? 'Go back to take remedy actions (Contact organizer / Report to A-Ming)' : 'Walk around the lab a bit more',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    // =========================================================================
    // CHAPTER 5 (Internal 3): 阿文的最後一天
    // =========================================================================
    function playCh3Intro() {
      window.BS.UI.startDialogue([
        {
          speaker: '離職同事 阿文（2F 辦公區旁）',
          speaker_en: 'Departing Colleague: A-Wen (2F Office)',
          portrait: 'colleague',
          text: '小安，下午五點了，今天是我最後一天！我正拿著「離職手續單」自己逐關跑流程——上次那批資料已經有清冊，我等等先回 2F 實驗區把個人區的原始紀錄移交進專案資料夾，接著再親自下 1F 找阿明組長做離職面談、簽保密確認，並親自把門禁卡繳回 1F 櫃台！',
          text_en: 'Xiao-An, it\'s 5:00 PM—my last day! I am taking my Offboarding Clearance Form through each station myself: the previous batch is already inventoried, so I\'ll first go to 2F Lab to transfer my raw log to the project folder, then head down to 1F myself for my exit interview with Lead A-Ming and to return my own badge at 1F Reception!'
        },
        {
          speaker: '離職同事 阿文',
          speaker_en: 'Departing Colleague: A-Wen',
          portrait: 'colleague',
          text: '對了小安，妳是這次的離職資安與權限窗口——我下個月改論文還需要之前開會用的「會議用摘要圖 A」，我原本的專案資料夾權限可以先留著嗎？',
          text_en: 'By the way, Xiao-An—since you\'re our offboarding & access coordinator, I need "Meeting Summary Figure A" for my thesis revision next month. Could you just leave my original project folder access open?'
        },
        {
          speaker: '小安（離職／資安窗口）',
          speaker_en: 'Xiao-An (Offboarding & InfoSec Coordinator)',
          portrait: 'player',
          text: '行政跑關由阿文本人自己辦，我身為離職資安窗口要負責「2F 工作電腦的權限移轉與停權」以及「逐關稽核覆核」！\n先到 2F 實驗區確認阿文自行移交檔案、小晴實測開啟，或先開值班電腦依 4 步驟引導查核進度吧！',
          text_en: 'A-Wen handles his own clearance errands; as Offboarding & InfoSec Coordinator, my role is managing system permissions at the 2F Duty PC and auditing each checkpoint!\nLet\'s verify A-Wen\'s file transfer and Xiao-Qing\'s test in 2F Lab, or open the Duty PC\'s 4-step guide first!'
        }
      ], () => {
        ctx.moveNpcTo('npc_colleague', 2, 10, 4, 'left');
        ctx.refreshHUD();
      });
    }

    function interactCh3(state, target) {
      switch (target.id) {
        case 'pc':
          handleCh3Computer(state);
          break;
        case 'duty_desk':
          handleCh3DutyDesk(state);
          break;
        case 'npc_colleague':
          handleCh3Colleague(state);
          break;
        case 'npc_qing':
          handleCh3Qing(state);
          break;
        case 'npc_lead':
          handleCh3Lead(state);
          break;
        case 'monitor':
          handleCh3LabTerminal(state);
          break;
        case 'reception':
          handleCh3Reception(state);
          break;
        case 'whiteboard':
          window.BS.UI.startDialogue([
            {
              speaker: '實驗白板',
              portrait: 'whiteboard',
              text: '白板已經整理乾淨。今天重點是把阿文個人區裡的原始量測紀錄移交給小晴，並完成 1F 門禁收回與權限終止！',
              text_en: 'The whiteboard is tidy. Today\'s focus is transferring raw records in A-Wen\'s workspace to Xiao-Qing, returning 1F access badge, and terminating permissions!'
            }
          ]);
          break;
        case 'samples':
          window.BS.UI.startDialogue([
            {
              speaker: '樣品保管箱',
              portrait: 'samples',
              text: '阿文已經把實體樣品清點收進樣品盒交給小晴了。接下來要確認電子原始紀錄的移交、存取權限與 1F 門禁卡回收！',
              text_en: 'A-Wen has inventoried physical samples and handed them to Xiao-Qing. Next is confirming digital record transfer, access revocation, and 1F badge return!'
            }
          ]);
          break;
      }
    }

    function handleCh3Computer(state) {
      const c = state.ch3;
      if (!c.openedChecklist) {
        c.openedChecklist = true;
        ctx.advanceTime(2);
        ctx.refreshHUD();
      }

      window.BS.UI.openOffboardModal(state, {
        onGrantQing() {
          c.qingHasProjectAccess = true;
          ctx.advanceTime(2);
          ctx.refreshHUD();
        },
        onShareAwenFigure(figure, access, email, role) {
          if (!c.clues.mingConfirmedScope || !Object.hasOwn(c.awenSharedFigures, figure) ||
              c.awenSharedFigures[figure] || access !== 'restricted' ||
              email.trim().toLowerCase() !== c.awenApprovedEmail || role !== 'viewer') return false;

          c.awenSharedFigures[figure] = true;
          c.awenPaperGrant = Object.values(c.awenSharedFigures).every(Boolean);
          ctx.advanceTime(1);
          ctx.refreshHUD();
          return true;
        },
        onRevokeAwenOrig() {
          const early = c.rawLogLocation !== 'project';
          c.awenOrigAccess = 'revoked';
          if (early) {
            c.interruptedByEarlyRevoke = true;
            window.BS.UI.showToast('⚠ 原始紀錄尚未移交就停權了！可找 2F 小晴確認，再下樓請 1F 阿明組長安排管理員移交！', true, 5200);
          }
          ctx.advanceTime(2);
          ctx.refreshHUD();
          return early;
        },
        onKeepAwenOrig() {
          c.awenOrigAccess = 'kept_explicit';
          c.everKeptExplicit = true;
          ctx.advanceTime(1);
          ctx.refreshHUD();
          window.BS.UI.showToast('⚠ 已暫時保留阿文原權限！請看「阿文視角」確認是否授權過廣。', true, 4200);
        }
      });
    }

    function handleCh3Colleague(state) {
      const c = state.ch3;
      c.clues.talkedToWen = true;
      ctx.refreshHUD();

      const choices = [];

      // Case 1: A-Wen is still in 2F Lab handling his own file handover
      if (!c.awenAt1F) {
        if (c.rawLogLocation !== 'project') {
          choices.push({
            label: `確認阿文自行將原始量測紀錄（${c.rawLogName}）移交至專案指定位置`,
            label_en: `Verify A-Wen transfers raw measurement log (${c.rawLogName}) to the project folder himself`,
            onSelect: () => {
              if (c.awenOrigAccess === 'revoked') {
                window.BS.Audio.alert();
                window.BS.UI.startDialogue([
                  {
                    speaker: '離職同事 阿文（2F 實驗區）',
                    portrait: 'colleague',
                    text: `咦？我正要自己登入個人工作區（${c.rawLogOrigPath}）把檔案移過去，但系統顯示我的原帳號已經被停權登不進去了！`,
                    text_en: `Wait—I just tried logging into my personal workspace (${c.rawLogOrigPath}) to transfer the file myself, but my original account has already been revoked!`
                  },
                  {
                    speaker: '離職同事 阿文',
                    portrait: 'colleague',
                    text: '沒關係，千萬別把我的整包原權限重開！我現在先自己下 1F 找阿明組長辦離職面談，妳也下樓請組長安排資訊管理員從後端單獨移交這份指定紀錄給小晴吧！',
                    text_en: 'No worries—please do NOT reopen my entire project permissions! I\'ll head down to 1F now for my exit interview with Lead A-Ming; please come downstairs and ask him to arrange an admin single-file transfer for Xiao-Qing!'
                  }
                ], () => {
                  c.awenAt1F = true;
                  ctx.moveNpcTo('npc_colleague', 1, 6, 11, 'up', true);
                  ctx.refreshHUD();
                  window.BS.UI.showToast('🚶 阿文已自行下樓至 1F 大廳辦理離職面談與門禁繳卡！', false, 3800);
                });
              } else {
                c.rawLogLocation = 'project';
                c.transferredBy = 'awen';
                ctx.advanceTime(3);
                ctx.refreshHUD();
                window.BS.Audio.success();
                window.BS.UI.showToast('✅ 阿文已自行將原始紀錄移交至專案指定位置，並下樓前往 1F 辦理離職手續！', false, 4200);
                window.BS.UI.startDialogue([
                  {
                    speaker: '離職同事 阿文（2F 實驗區）',
                    portrait: 'colleague',
                    text: `好了！我已經用自己帳號把個人工作區的「${c.rawLogName}」完整移交到專案指定位置（${c.rawLogTargetPath}）了。`,
                    text_en: `Done! I just moved "${c.rawLogName}" from my personal workspace to the designated project location (${c.rawLogTargetPath}) using my own account.`
                  },
                  {
                    speaker: '離職同事 阿文',
                    portrait: 'colleague',
                    text: c.qingHasProjectAccess
                      ? '小晴權限已經開通了，妳可以先請旁邊的小晴實測開啟。那我先拿著離職手續單**自己下 1F 大廳**找阿明組長做離職面談、申請論文用圖 A 核簽，順便**親自去 1F 櫃台繳回門禁卡**，辦好再請妳下樓覆核喔！'
                      : '記得回 2F 值班電腦（步驟 1）幫小晴開通專案權限，再請旁邊的小晴實測開啟！我先拿著離職手續單**自己下 1F 大廳**找阿明組長做離職面談、申請論文用圖 A 核簽，順便**親自去 1F 櫃台繳回門禁卡**，等妳下樓覆核！',
                    text_en: c.qingHasProjectAccess
                      ? 'Xiao-Qing already has access, so have her test opening it here. I\'m taking my clearance form **down to 1F Lobby myself** for my exit interview with Lead A-Ming, to request Figure A approval, and to **return my own access badge at 1F Reception**—see you downstairs for verification!'
                      : 'Remember to open 2F Duty PC (Step 1) to grant Xiao-Qing access, then have her test opening the file! Meanwhile, I\'ll take my clearance form **down to 1F Lobby myself** for my exit interview with Lead A-Ming and to **return my own badge at 1F Reception**!'
                  }
                ], () => {
                  c.awenAt1F = true;
                  ctx.moveNpcTo('npc_colleague', 1, 6, 11, 'up', true);
                  ctx.refreshHUD();
                });
              }
            }
          });
        }

        if (!c.ndaRemindedToAwen) {
          choices.push({
            label: '先行核對個人設備清查與離職後保密義務（後續仍須於 1F 簽核）',
            label_en: 'Pre-check personal device clearance & post-departure confidentiality obligations',
            onSelect: () => {
              c.ndaRemindedToAwen = true;
              ctx.advanceTime(2);
              ctx.refreshHUD();
              window.BS.Audio.success();
              window.BS.UI.showToast('✅ 已覆核：阿文確認個人設備零機密留存與離職保密義務！', false, 3600);
              window.BS.UI.startDialogue([
                {
                  speaker: '小安（離職／資安窗口）',
                  portrait: 'player',
                  text: '阿文，離職稽核表中有一項要確認：個人電腦與隨身碟均已清查、無留存未核准的研究資料與原始數據；離職後保密約定仍持續有效，論文修訂僅限核准的會議用摘要圖 A 喔。',
                  text_en: 'A-Wen, checking one item on the offboarding audit: please confirm your personal PC and USB drives are cleared with zero unapproved lab data retained, and that ongoing confidentiality obligations remain binding after departure (thesis revision limited to approved Figure A).'
                },
                {
                  speaker: '離職同事 阿文',
                  portrait: 'colleague',
                  text: '沒問題！個人電腦跟隨身碟我都自己清查乾淨了，保密確認單我也會親自簽好交給阿明組長存查，這項可以放心勾選覆核！',
                  text_en: 'All clear! I already scrubbed my personal PC and USB drives myself, and I\'ll sign the confidentiality acknowledgment with Lead A-Ming—feel free to verify this item!'
                }
              ]);
            }
          });
        }

        choices.push({
          label: '先處理其他稽核項目',
          label_en: 'Handle other audit items first',
          onSelect: () => {}
        });

        window.BS.UI.startDialogue([
          {
            speaker: '離職同事 阿文（2F 實驗區）',
            portrait: 'colleague',
            text: `小安，我正在 2F 整理自己的交接檔案。還有一份原始量測紀錄「${c.rawLogName}」目前在我的個人工作區（${c.rawLogOrigPath}），我確認好馬上移到專案資料夾，接著就自己下 1F 辦主管核簽跟親繳門禁卡！`,
            text_en: `Xiao-An, I\'m wrapping up my own files here in 2F Lab. My raw measurement log "${c.rawLogName}" is still in my personal workspace (${c.rawLogOrigPath})—once I transfer it to the project folder, I\'ll head down to 1F myself for supervisor sign-off and personal badge return!`,
            choices
          }
        ]);
        return;
      }

      // Case 2: A-Wen has moved down to 1F Lobby to handle his own exit interview & badge return!
      if (!c.ndaRemindedToAwen) {
        choices.push({
          label: '📝 覆核阿文於 1F 簽署「離職後保密義務與個人設備零機密確認書」',
          label_en: '📝 Audit A-Wen\'s signed Post-Departure Confidentiality & Zero-Data-Removal Confirmation',
          onSelect: () => {
            c.ndaRemindedToAwen = true;
            ctx.advanceTime(2);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.showToast('✅ 已覆核：阿文完成離職後保密義務與零機密攜出簽署！', false, 3600);
            window.BS.UI.startDialogue([
              {
                speaker: '離職同事 阿文（1F 大廳）',
                portrait: 'colleague',
                text: '剛剛跟阿明組長做完離職面談，我已經親筆簽好「離職後持續保密義務與個人設備零機密留存確認書」了！個人筆電跟隨身碟也都清查乾淨，絕不帶走未核准的研究數據。',
                text_en: 'I just finished my exit interview with Lead A-Ming and personally signed the Post-Departure Confidentiality & Zero-Data-Removal Confirmation! My laptop and USB drives are completely clean.'
              },
              {
                speaker: '小安（離職／資安窗口）',
                portrait: 'player',
                text: '確認簽署無誤，我把離職手續單的「保密義務確認」欄蓋章覆核完成！',
                text_en: 'Signature verified! I\'ve stamped and logged the Confidentiality Confirmation on your clearance sheet!'
              }
            ]);
          }
        });
      }

      if (!c.badgeReturned) {
        choices.push({
          label: '🪪 見證阿文本人向旁邊 1F 櫃台親繳實體門禁卡並覆核註銷',
          label_en: '🪪 Witness A-Wen personally return his badge at 1F Reception & verify deactivation',
          onSelect: () => {
            c.awenGaveBadge = true;
            c.badgeReturned = true;
            ctx.advanceTime(2);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.showToast('✅ 已見證阿文本人親繳門禁卡，並於 1F 櫃台覆核註銷登記！', false, 4000);
            window.BS.UI.startDialogue([
              {
                speaker: '離職同事 阿文（1F 大門櫃台旁）',
                portrait: 'colleague',
                text: '櫃台您好，今天是我離職日，這張實驗室實體門禁卡依規定由我本人親自繳回並簽名註銷！',
                text_en: 'Hello Reception—today is my last day, and per policy I am personally handing back my physical lab access badge and signing for deactivation!'
              },
              {
                speaker: '1F 大門接待櫃台',
                portrait: 'reception',
                text: '收到阿文本人繳回之門禁卡，系統已登錄停用！請離職窗口小安在回收單覆核簽章。（提醒：實體門禁與 2F 電子檔案權限分開管制，電子權限請於 2F 電腦確認終止！）',
                text_en: 'Received A-Wen\'s badge in person and deactivated it in the system! Offboarding coordinator Xiao-An has co-signed the log. (Reminder: Physical badge and 2F digital access are governed separately!)'
              }
            ]);
          }
        });
      }

      choices.push({
        label: '先處理其他稽核項目',
        label_en: 'Handle other audit items first',
        onSelect: () => {}
      });

      const awen1FText = c.badgeReturned && c.ndaRemindedToAwen
        ? '我在 1F 的離職面談、保密簽署跟本人親繳門禁卡都自己辦妥囉！剩下 2F 工作電腦的電子權限隔離與最後結案，就麻煩資安窗口小安確認啦！'
        : '我已經自己下樓到 1F 大廳跑離職手續單了！剛跟阿明組長討論完論文用圖 A 的核簽，正在旁邊把離職保密確認跟本人親繳門禁卡辦完，請資安窗口小安現場覆核一下！';
      const awen1FTextEn = c.badgeReturned && c.ndaRemindedToAwen
        ? 'I\'ve finished my exit interview, confidentiality sign-off, and personal badge return here on 1F! The remaining 2F Duty PC access isolation and final sign-off are up to you, Coordinator Xiao-An!'
        : 'I came down to 1F Lobby myself to run through my clearance slip! I\'m finishing my confidentiality sign-off and personal badge return right here—please witness and audit them, Xiao-An!';

      window.BS.UI.startDialogue([
        {
          speaker: '離職同事 阿文（1F 大廳）',
          portrait: 'colleague',
          text: awen1FText,
          text_en: awen1FTextEn,
          choices
        }
      ]);
    }

    function handleCh3Qing(state) {
      const c = state.ch3;
      c.clues.talkedToQing = true;
      ctx.refreshHUD();

      if (c.qingConfirmedOpen) {
        window.BS.UI.startDialogue([
          {
            speaker: '接手同事 小晴（2F 實驗區）',
            portrait: 'qing',
            text: `我剛剛已經確認「${c.rawLogName}」在專案資料夾可以正常開啟，離職手續單的接收人確認也簽好了！阿文自己會下 1F 辦主管面談跟親繳門禁卡，剩下 2F 電子權限停權跟各關卡覆核就交給資安窗口小安囉。`,
            text_en: `I just confirmed that "${c.rawLogName}" opens normally in the project folder and signed off as successor! A-Wen will handle his 1F exit interview and badge return himself—the 2F access revocation and final audit are up to you, Coordinator Xiao-An.`
          }
        ]);
        return;
      }

      // The folder permission and the presence of the file are independent.
      if (c.rawLogLocation !== 'project') {
        const accessNote = c.qingHasProjectAccess ? '我已經有專案資料夾的權限了。' : '';
        const accessNoteEn = c.qingHasProjectAccess ? 'I already have access to the project folder. ' : '';
        if (c.awenOrigAccess === 'revoked') {
          window.BS.Audio.alert();
          window.BS.UI.startDialogue([
            {
              speaker: '接手同事 小晴（2F 實驗區）',
              portrait: 'qing',
              text: `${accessNote}小安！我接手星空計畫最需要「${c.rawLogName}」這份原始量測紀錄，但專案指定位置（${c.rawLogTargetPath}）裡是空的！`,
              text_en: `${accessNoteEn}Xiao-An! To take over Project StarSky, I urgently need the raw measurement log "${c.rawLogName}", but the project destination (${c.rawLogTargetPath}) is empty!`
            },
            {
              speaker: '接手同事 小晴',
              portrait: 'qing',
              text: '剛剛聽阿文說他的原權限已經先被終止了，他自己也登不進去拿……快下樓找 1F 的阿明組長，請求由管理員協助單獨移交那一份紀錄吧！（不用恢復阿文整包權限喔！）',
              text_en: "I just heard from A-Wen that his original permissions were already terminated, so he can't log in to retrieve it either... Head downstairs to find Team Lead A-Ming on 1F, and request an administrator-assisted transfer of that specific record! (No need to restore A-Wen's entire project access!)"
            }
          ]);
        } else {
          window.BS.UI.startDialogue([
            {
              speaker: '接手同事 小晴（2F 實驗區）',
              portrait: 'qing',
              text: `嗨小安！我接手阿文的星空計畫，最關鍵的是要確認能找到並開啟「${c.rawLogName}」這份原始量測紀錄。`,
              text_en: `Hi Xiao-An! In taking over Project StarSky from A-Wen, the most critical step is confirming we can find and open the raw measurement log "${c.rawLogName}".`
            },
            {
              speaker: '接手同事 小晴',
              portrait: 'qing',
              text: `${accessNote}我剛去專案資料夾（${c.rawLogTargetPath}）看過，目前還沒看到檔案，應該還在阿文的個人工作區！麻煩先請旁邊的阿文移交過來，移交後再來讓我測開看看。`,
              text_en: `${accessNoteEn}I just checked the project folder (${c.rawLogTargetPath}) and didn't see the file yet—it must still be in A-Wen's personal workspace! Please ask A-Wen right beside you to transfer it over, and then let me test opening it.`
            }
          ]);
        }
        return;
      }

      // Case B: File transferred, but Qing lacks permission!
      if (!c.qingHasProjectAccess) {
        window.BS.Audio.alert();
        window.BS.UI.startDialogue([
          {
            speaker: '接手同事 小晴（2F 實驗區）',
            portrait: 'qing',
            text: `我看到「${c.rawLogName}」已經移交到專案指定位置（${c.rawLogTargetPath}）了！我現在點開測測看……`,
            text_en: `I see that "${c.rawLogName}" has been transferred to the designated project location (${c.rawLogTargetPath})! Let me click and test opening it now...`
          },
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '哎呀，系統跳出「權限不足，無法開啟」！檔案雖然移交過來了，但我的帳號還沒開通這個專案資料夾的存取權限。麻煩到 2F 值班電腦幫我開通並用「小晴視角」預覽確認，再來找我測開！',
            text_en: 'Oops, the system says "Insufficient permissions, unable to open"! Although the file has been transferred, my account hasn\'t been granted access to this project folder yet. Please head to the 2F Duty PC to grant my access and verify with "Xiao-Qing View" preview before testing again!'
          }
        ]);
        return;
      }

      // Case C: File transferred AND Qing has access -> Direct confirmation in dialogue!
      c.qingConfirmedOpen = true;
      ctx.advanceTime(2);
      ctx.refreshHUD();
      window.BS.Audio.success();
      window.BS.UI.showToast('✅ 小晴已實測開啟原始紀錄並確認接收！交接清單已更新！', false, 4000);
      window.BS.UI.startDialogue([
        {
          speaker: '接手同事 小晴（2F 實驗區）',
          portrait: 'qing',
          text: `我現在直接點開 ${c.rawLogTargetPath} 測試……`,
          text_en: `I will open and test ${c.rawLogTargetPath} right away...`
        },
        {
          speaker: '接手同事 小晴',
          portrait: 'qing',
          text: '成功打開了！量測欄位、日期和原始波形全都完整無缺！我已經在交接清單勾選「接收人已確認（小晴）」了，你可以安心進行後續的權限終止和 1F 門禁收回囉！',
          text_en: 'Opened successfully! Measurement columns, dates, and raw waveforms are completely intact! I have checked "Recipient Confirmed (Xiao-Qing)" on the handover checklist. You can now proceed with terminating access and returning the 1F access badge!'
        }
      ]);
    }

    function handleCh3LabTerminal(state) {
      const c = state.ch3;
      c.clues.inspectedLabTerminal = true;
      ctx.refreshHUD();
      window.BS.Audio.select();
      const statusTextZh = c.rawLogLocation === 'project'
        ? c.qingConfirmedOpen
          ? '✅ 已移交至指定位置，小晴已確認開啟'
          : c.qingHasProjectAccess
          ? '🟡 已移交且小晴權限已開通（待小晴親自確認）'
          : '⚠ 已移交，但小晴尚無開啟權限（請至 2F 值班電腦開通）'
        : '❌ 尚在阿文個人工作區（未移交）';

      const statusTextEn = c.rawLogLocation === 'project'
        ? c.qingConfirmedOpen
          ? '✅ Transferred to destination; Xiao-Qing verified opening'
          : c.qingHasProjectAccess
          ? '🟡 Transferred & Xiao-Qing granted access (Awaiting verification)'
          : '⚠ Transferred, but Xiao-Qing lacks access (Grant at 2F Duty PC)'
        : '❌ In A-Wen personal workspace (Not transferred)';

      window.BS.UI.startDialogue([
        {
          speaker: '2F 實驗紀錄電腦（交接檔案對照）',
          portrait: 'monitor',
          text:
            `【交接清單位址對照】\n` +
            `• 檔名：${c.rawLogName}\n` +
            `• 原位置：${c.rawLogOrigPath}\n` +
            `• 接手指定位置：${c.rawLogTargetPath}\n` +
            `• 目前狀態：${statusTextZh}`,
          text_en:
            `[Handover Path Cross-Reference]\n` +
            `• File: ${c.rawLogName}\n` +
            `• Original Path: ${c.rawLogOrigPath}\n` +
            `• Handover Target Path: ${c.rawLogTargetPath}\n` +
            `• Status: ${statusTextEn}`
        }
      ]);
    }

    function handleCh3Lead(state) {
      const c = state.ch3;
      const choices = [];

      // Priority: Admin-assisted single-file transfer remediation (Route 2!)
      if (c.interruptedByEarlyRevoke && c.rawLogLocation !== 'project') {
        choices.push({
          label: `🚒 補救請求：已提早終止阿文原權限，請管理員協助移交指定紀錄（${c.rawLogName}）`,
          label_en: `🚒 Remediation Request: A-Wen's access was revoked early; request admin transfer of record (${c.rawLogName})`,
          onSelect: () => {
            c.rawLogLocation = 'project';
            c.transferredBy = 'admin';
            c.adminTransferCompleted = true;
            ctx.advanceTime(3);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.showToast('🚒 管理員已單獨移交指定原始紀錄（未恢復阿文整包權限）！', false, 4200);
            window.BS.UI.startDialogue([
              {
                speaker: '負責人 阿明組長（1F 大廳）',
                portrait: 'lead',
                text: '了解！離職停權太早確實常讓交接中斷，但千萬不能因此把阿文原本整包專案權限又重新打開。',
                text_en: "Understood! Revoking access too early often interrupts handovers, but we must never restore A-Wen's full project access package just for this."
              },
              {
                speaker: '負責人 阿明組長',
                portrait: 'lead',
                text: `我馬上聯繫資訊管理員，從後端直接把指定的那一份「${c.rawLogName}」移交到專案指定位置（${c.rawLogTargetPath}）……好了，已完成移交！`,
                text_en: `I'll contact IT Admin right now to transfer that specific record "${c.rawLogName}" directly from backend to the designated project location (${c.rawLogTargetPath})... Done, transferred!`
              },
              {
                speaker: '負責人 阿明組長',
                portrait: 'lead',
                text: '接下來你回 2F 確認小晴的存取權限，並請小晴親自打開確認無誤就行。這段中斷與管理員補救過程也會完整記在交班紀錄裡！',
                text_en: "Now go back to 2F to verify Xiao-Qing's access permissions and have her open and verify it. This interruption and admin remediation process will also be fully documented in the handover notes!"
              }
            ]);
          }
        });
      }

      choices.push({
        label: c.clues.mingConfirmedScope
          ? '再次確認阿文後續改論文的授權核簽範圍'
          : '審核阿文提出的論文用圖申請：確認核准範圍、帳號與原權限終止原則',
        label_en: c.clues.mingConfirmedScope
          ? "Reconfirm A-Wen's approved thesis figure scope"
          : "Review A-Wen's thesis figure request: confirm approved scope, account & original access revocation",
        onSelect: () => {
          c.clues.mingConfirmedScope = true;
          ctx.advanceTime(2);
          ctx.refreshHUD();
          window.BS.Audio.success();
          window.BS.UI.showToast('✅ 已由 1F 阿明組長核簽：僅圖 A・指定帳號檢視・原權限須終止！', false, 4000);
          window.BS.UI.startDialogue([
            {
              speaker: '負責人 阿明組長（1F 大廳）',
              portrait: 'lead',
              text: '阿文剛才向我提出下個月改論文的需求，我已經審核完畢：他原本整個專案資料夾權限**絕不能保留**，離職當日必須終止，避免他繼續看到與論文無關的機密資料！',
              text_en: "A-Wen just submitted his request for thesis revisions next month, and I've completed the review: his original full project folder access CANNOT be retained—it must be terminated on departure day!"
            },
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: `我正式核簽授權阿文以 ${c.awenApprovedEmail} 檢視「會議用摘要圖 A」，僅供論文修訂使用。請妳以權限窗口身分回 2F 值班電腦（步驟 2），將圖 A 設為「受限制」並加入核准帳號為「檢視者」。`,
              text_en: `I formally approve Viewer access to "Meeting Summary Figure A" for manuscript revisions using ${c.awenApprovedEmail}. As access coordinator, please configure Figure A at 2F Duty PC (Step 2) as Restricted with that account as Viewer.`
            },
            {
              speaker: '負責人 阿明組長',
              portrait: 'lead',
              text: '另外提醒，離職手續單的「實體門禁卡」須由阿文本人親自到旁邊 1F 櫃台繳回註銷、不得代還，妳在現場覆核簽章即可；「離職後保密義務確認」也會在這邊一併簽署覆核喔！',
              text_en: "Also remember: per HR policy, A-Wen must return his physical access badge in person at 1F Reception (no proxy returns)—you just witness and co-sign the log, along with auditing his exit confidentiality sign-off!"
            }
          ]);
        }
      });

      if (!c.ndaRemindedToAwen) {
        choices.push({
          label: '📝 會同阿明組長覆核阿文「離職面談與離職後保密義務簽署」',
          label_en: '📝 Co-audit A-Wen\'s Exit Interview & Post-Departure Confidentiality Sign-off with Lead A-Ming',
          onSelect: () => {
            c.ndaRemindedToAwen = true;
            ctx.advanceTime(2);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.showToast('✅ 已由主管主持完成離職保密義務簽署，小安完成窗口覆核！', false, 3800);
            window.BS.UI.startDialogue([
              {
                speaker: '負責人 阿明組長（1F 大廳）',
                portrait: 'lead',
                text: '離職面談已由我向阿文正式重申：離開實驗室後保密約定依然持續有效，未經核准之原始數據與製程筆記不得備份攜出；論文修訂僅限核准的會議用摘要圖 A。阿文也已親筆簽署並確認個人設備零機密留存！',
                text_en: 'During the exit interview, I formally reaffirmed with A-Wen that confidentiality obligations continue after departure, no unapproved raw data or process notes may be taken, and his personal devices are cleared. A-Wen has signed the acknowledgment!'
              },
              {
                speaker: '小安（離職／資安窗口）',
                portrait: 'player',
                text: '收到主管與阿文雙簽文件，我立刻在離職稽核單上覆核登錄「離職保密義務確認」完成！',
                text_en: 'Received the countersigned form from both supervisor and A-Wen—I\'ve logged the Exit Confidentiality Confirmation on our audit record!'
              }
            ]);
          }
        });
      }

      choices.push({
        label: '確認這兩層樓還有哪些交接步驟',
        label_en: 'Check remaining handover steps across both floors',
        onSelect: () => {
          const pending = window.BS.State.getCh3PendingItems(state);
          let pendingZh = pending.length === 0
            ? '全部交接項目都完成得滴水不漏！上 2F 辦公區值班桌填寫交班紀錄就能下班囉。'
            : `目前還有 ${pending.length} 項待處理：\n• ${pending.join('\n• ')}`;
          let pendingEn = pending.length === 0
            ? 'All handover items completed flawlessly! Go to the 2F Duty Desk to fill in handover notes and clock out.'
            : `Currently ${pending.length} items pending:\n• ${pending.join('\n• ')}`;
          window.BS.UI.startDialogue([
            {
              speaker: '負責人 阿明組長（1F 大廳）',
              portrait: 'lead',
              text: pendingZh,
              text_en: pendingEn
            }
          ]);
        }
      });

      choices.push({
        label: '先忙其他項目',
        label_en: 'Attend to other tasks first',
        onSelect: () => {}
      });

      window.BS.UI.startDialogue([
        {
          speaker: '負責人 阿明組長（1F 大廳）',
          portrait: 'lead',
          text: '小安，我正在 1F 櫃台旁處理阿文的離職核簽。離職當日一定要把研究交接、電子權限終止跟 1F 門禁卡回收分頭確認清楚喔！',
          text_en: "Xiao-An, I'm processing A-Wen's departure sign-offs here at the 1F counter. On departure day, be sure to verify research handovers, digital access revocations, and 1F physical badge returns separately!",
          choices
        }
      ]);
    }

    function handleCh3Reception(state) {
      const c = state.ch3;
      if (c.badgeReturned) {
        window.BS.UI.startDialogue([
          {
            speaker: '1F 大門接待櫃台（門禁憑證登記）',
            portrait: 'reception',
            text: '✅ 阿文本人已親至櫃台繳回實體門禁卡並簽名註銷，離職窗口小安已完成覆核。\n（提醒：實體門禁卡與 2F 電子檔案權限分開管制，電子權限請於 2F 值班電腦確認終止！）',
            text_en: "✅ A-Wen personally returned his physical access badge and signed for deactivation, verified by Coordinator Xiao-An.\n(Reminder: Physical badges and 2F digital permissions are controlled separately; confirm digital termination at 2F Duty PC!)"
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '1F 大門接待櫃台（門禁憑證登記）',
          portrait: 'reception',
          text: c.awenAt1F
            ? '依 HR 離職規定，實體門禁卡須由「離職當事人本人親繳並簽名註銷」（不可由同事代還）。\n阿文本人已經下樓在 1F 櫃台旁辦理繳卡了，要現在見證阿文親繳並由資安窗口覆核註銷登記嗎？'
            : '依 HR 離職規定，實體門禁卡須由「離職當事人（阿文）本人親繳並簽名註銷」，不得由同事代還。\n目前阿文還在 2F 整理交接檔案；要由櫃台內線通知阿文本人下來親繳門禁卡，並由妳現場覆核登記嗎？',
          text_en: c.awenAt1F
            ? "Per HR policy, physical access badges must be returned and signed in person by the departing employee (no proxy returns).\nA-Wen is already here at 1F Reception handing in his badge—witness his personal return and co-sign the deactivation log now?"
            : "Per HR policy, physical access badges must be returned in person by A-Wen himself (no proxy returns).\nA-Wen is currently wrapping up on 2F—page A-Wen to come down in person to return his badge while you witness and co-sign the log?",
          choices: [
            {
              label: c.awenAt1F
                ? '🪪 見證阿文本人親繳門禁卡並覆核註銷登記'
                : '📞 通知阿文本人至 1F 櫃台親繳門禁卡並現場覆核',
              label_en: c.awenAt1F
                ? "🪪 Witness A-Wen's personal badge return & co-sign deactivation"
                : "📞 Page A-Wen to return his badge in person at 1F Reception & co-sign",
              onSelect: () => {
                c.awenGaveBadge = true;
                c.badgeReturned = true;
                if (c.rawLogLocation === 'project' && !c.awenAt1F) {
                  c.awenAt1F = true;
                  ctx.moveNpcTo('npc_colleague', 1, 6, 11, 'up', true);
                }
                ctx.advanceTime(2);
                ctx.refreshHUD();
                window.BS.Audio.success();
                window.BS.UI.showToast('✅ 已見證阿文本人親繳門禁卡並完成 1F 覆核註銷登記！', false, 4000);
                window.BS.UI.startDialogue([
                  {
                    speaker: '1F 大門接待櫃台',
                    portrait: 'reception',
                    text: c.awenAt1F
                      ? '阿文本人已親手交還門禁卡並簽名註銷，小安也已完成窗口覆核！門禁回收紀錄已同步更新至離職手續單。'
                      : '已透過內線通知阿文本人下樓親繳門禁卡並完成簽名註銷（後續上 2F 收尾將改發臨時管制訪客證），小安已完成窗口覆核！',
                    text_en: c.awenAt1F
                      ? "A-Wen handed in his physical badge in person and signed for deactivation, co-signed by Coordinator Xiao-An! Status updated on the clearance form."
                      : "A-Wen came down in person to return and sign off his badge (temporary escorted pass issued if returning to 2F), co-signed by Coordinator Xiao-An!"
                  }
                ]);
              }
            },
            {
              label: '等阿文辦完 2F 移交下來再現場覆核',
              label_en: 'Wait until A-Wen finishes 2F transfer and comes down',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh3DutyDesk(state) {
      if (state.handoverDone) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（交班紀錄簿）',
            portrait: 'desk',
            text: '第五章「阿文的最後一天」已經完成交班！要重新檢視通關畫面與交班紀錄，還是再挑戰其他路線呢？',
            text_en: 'Chapter 5 "A-Wen\'s Last Day" handover is completed! Would you like to review the clearance screen and handover notes, or try a different route?',
            choices: [
              {
                label: '🏆 重新檢視通關畫面與交班紀錄',
                label_en: '🏆 Review clearance screen & handover notes',
                onSelect: () => {
                  const result = window.BS.State.evaluateChapter3Handover(state);
                  window.BS.UI.openClearScreen(result, {
                    onReplay: () => ctx.restartChapter(),
                    onReturnMenu: () => ctx.returnToMenu(),
                    onStartChapter: (ch) => ctx.startChapter(ch)
                  });
                }
              },
              {
                label: '🔄 再玩一次第五章',
                label_en: '🔄 Replay Chapter 5',
                onSelect: () => ctx.restartChapter()
              },
              {
                label: '🏠 返回首頁選單',
                label_en: '🏠 Return to Main Menu',
                onSelect: () => ctx.returnToMenu()
              },
              {
                label: '先取消',
                label_en: 'Cancel',
                onSelect: () => {}
              }
            ]
          }
        ]);
        return;
      }

      if (!window.BS.State.canHandover(state)) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（交班紀錄簿）',
            portrait: 'desk',
            text: '還沒開始處理阿文的離職交接喔！請先打開旁邊的 2F 值班電腦查看交接清單與存取預覽，或找 2F 的阿文與小晴、1F 的阿明組長與大門櫃台確認事項。',
            text_en: "Departure handover hasn't started yet! Please open the adjacent 2F Duty PC to inspect the handover checklist and access preview, or consult A-Wen and Xiao-Qing on 2F, and Team Lead A-Ming and 1F Reception Desk."
          }
        ]);
        return;
      }

      const pending = window.BS.State.getCh3PendingItems(state);
      const hasPending = pending.length > 0;

      window.BS.UI.startDialogue([
        {
          speaker: '2F 值班桌（交班紀錄簿）',
          portrait: 'desk',
          text: hasPending
            ? `⚠ 目前交接清單還有 ${pending.length} 項待辦未完成（例如：${pending[0]}）。確定要帶著待辦事項直接交班嗎？`
            : '太棒了！所有跨樓層離職交接、權限終止、兩張圖的個別共用、1F 門禁收回與保密提醒都已完成！要現在填寫交班紀錄並下班嗎？',
          text_en: hasPending
            ? `⚠ There are still ${pending.length} pending items on the handover checklist (e.g., ${pending[0]}). Are you sure you want to proceed with handover while items remain incomplete?`
            : 'Excellent! All cross-floor handovers, permission revocations, restricted sharing for both figures, 1F badge returns, and confidentiality reminders are complete! Fill in handover notes and clock out now?',
          choices: [
            {
              label: hasPending ? '✍ 仍帶著待辦事項交班（檢視風險與未完成項目）' : '✍ 填寫交班紀錄並完成本章',
              label_en: hasPending ? '✍ Proceed with handover anyway (Review risks & pending items)' : '✍ Fill in handover notes & complete chapter',
              onSelect: () => {
                state.handoverDone = true;
                state.timeMinutes = Math.max(state.timeMinutes, 17 * 60 + 25);
                ctx.refreshHUD();
                const result = window.BS.State.evaluateChapter3Handover(state);
                if (window.BS.Analytics) {
                  window.BS.Analytics.trackChapterComplete(state);
                }
                if (result.hasRisk) {
                  window.BS.Audio.alert();
                } else {
                  window.BS.Audio.fanfare();
                }
                window.BS.UI.openClearScreen(result, {
                  onReplay: () => ctx.restartChapter(),
                  onReturnMenu: () => ctx.returnToMenu(),
                  onStartChapter: (ch) => ctx.startChapter(ch)
                });
              }
            },
            {
              label: hasPending ? '先回去補齊剩餘交接事項' : '再在兩層樓繞一下',
              label_en: hasPending ? 'Go back and finish pending handover items' : 'Walk around both floors a bit more',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    // =========================================================================
    // CHAPTER 4 (Internal 4): 研發資料的整理與盤點
    // =========================================================================
    function playCh4Intro() {
      window.BS.UI.startDialogue([
        {
          speaker: '小安（2F 量測實驗區）',
          speaker_en: 'Xiao-An (2F Measurement Lab)',
          portrait: 'player',
          text: '今天要跟阿文測試星空計畫的量測條件。先到 2F 量測實驗區找阿文，做完實驗再整理資料。',
          text_en: 'Meet A-Wen in the 2F lab to test measurement conditions before organizing the project records.'
        }
      ], () => {
        ctx.refreshHUD();
      });
    }

    function completeCh4Handover(state) {
      state.handoverDone = true;
      ctx.refreshHUD();
      const result = window.BS.State.evaluateChapter4Handover(state);
      if (window.BS.Analytics) {
        window.BS.Analytics.trackChapterComplete(state);
      }
      if (result.hasRisk) {
        window.BS.Audio.alert();
      } else {
        window.BS.Audio.fanfare();
      }
      window.BS.UI.openClearScreen(result, {
        onReplay: () => ctx.restartChapter(),
        onReturnMenu: () => ctx.returnToMenu(),
        onStartChapter: (ch) => ctx.startChapter(ch)
      });
    }

    function interactCh4(state, target) {
      switch (target.id) {
        case 'npc_colleague':
          handleCh4Colleague(state);
          break;
        case 'monitor':
          handleCh4Furnace(state);
          break;
        case 'samples':
          handleCh4LabBench(state, target.id);
          break;
        case 'whiteboard':
          window.BS.UI.startDialogue([
            {
              speaker: '2F 實驗白板',
              speaker_en: '2F Lab Whiteboard',
              portrait: 'desk',
              text: '白板上標出星空計畫兩組實驗編號的對應關係：\n• Z-01～Z-03（今日主線｜退火爐）：ZnO:Mg 表面粗糙度測試（Z-01 公開文獻基準、Z-02 少量摻鎂、Z-03 調整退火條件），做完後到 2F 值班電腦分類建檔。\n• M-01～M-04（選做練習｜實驗筆記本）：早期薄膜厚度量測筆記，可用來練習如何用編號將紙本筆記連回原始檔，並保留試錯紀錄。',
              text_en: 'The whiteboard explains both StarSky experiment ID series:\n• Z-01–Z-03 (Today’s Main Task | Annealing Furnace): ZnO:Mg roughness runs (Z-01 public baseline, Z-02 Mg-doped, Z-03 modified anneal), then catalog 3 records at the 2F Duty PC.\n• M-01–M-04 (Optional Practice | Lab Notebook): Earlier film-thickness runs for practicing raw-file linking and trial-history retention.'
            }
          ]);
          break;
        case 'pc':
          handleCh4OfficePC(state);
          break;
        case 'duty_desk':
          handleCh4DutyDesk(state);
          break;
        case 'npc_qing':
          handleCh4Qing(state);
          break;
        case 'npc_lead':
          handleCh4Lead(state);
          break;
        case 'cleanroom_window':
          window.BS.UI.startDialogue([
            {
              speaker: '1F 管制實驗區觀測窗',
              speaker_en: '1F Cleanroom Window',
              portrait: 'monitor',
              text: '透過觀測窗可看見星空計畫量測機台。機密技術參數與原始數據均保存在受控資料夾，不抄入清單中。',
              text_en: 'Looking through the observation window, the StarSky measurement equipment is visible. Confidential technical parameters and raw data are kept in access-controlled folders, not copied into the inventory.'
            }
          ]);
          break;
        default:
          break;
      }
    }

    function openCh4LabRecordsWorkflow(state) {
      window.BS.UI.openDataCardsModal(state, {
        onProgress: () => {
          ctx.advanceTime(2);
          ctx.refreshHUD();
        },
        onComplete: () => {
          ctx.advanceTime(5);
          ctx.refreshHUD();
          const readyForPC = state.ch4.experimentsCompleted >= 3;
          window.BS.UI.startDialogue([
            {
              speaker: '同事 阿文（2F 實驗區）',
              speaker_en: 'Colleague: A-Wen (2F Lab)',
              portrait: 'colleague',
              text: readyForPC
                ? '太好了！M-01～M-04 筆記與原始檔都對起來了，第 03 輪改善不明顯的紀錄也有保留下來。\n今天退火爐的 Z-01～Z-03 也都做完了，快去左邊 2F 值班電腦把這三份資料整理建檔吧！'
                : '太好了！M-01～M-04 筆記與原始檔都對起來了，第 03 輪試錯紀錄也有保留下來。\n接下來去實驗區上方用退火爐做完今天的 Z-01～Z-03 測試，再去 2F 值班電腦把三份資料整理建檔吧！',
              text_en: readyForPC
                ? 'Great! All M-01–M-04 notebook entries and raw exports are linked, and M-03 is preserved.\nSince today\'s Z-01–Z-03 annealing runs are also done, let\'s head to the 2F Duty PC to organize the three StarSky records!'
                : 'Great! The M-01–M-04 traceability practice is complete and M-03 is preserved.\nNext, finish today\'s Z-01–Z-03 runs at the annealing furnace above, then organize the three records at the 2F Duty PC!'
            }
          ], () => {
            ctx.refreshHUD();
          });
        }
      });
    }

    function handleCh4LabBench(state, objId) {
      const c = state.ch4;
      const isMonitor = objId === 'monitor';
      if (!c.talkedToAwen) {
        window.BS.UI.startDialogue([
          {
            speaker: isMonitor ? '儀器電腦（原始讀數檔）' : '選做｜實驗筆記本（M-01～M-04）',
            speaker_en: isMonitor ? 'Instrument PC (Raw Files)' : 'Optional | Lab Notebook (M-01–M-04)',
            portrait: isMonitor ? 'monitor' : 'desk',
            text: isMonitor
              ? '螢幕上開著幾個檔名很像的量測 CSV 檔案與整理表格。先找旁邊的阿文問問他今天要做哪組測試吧！'
              : '實驗台上攤開著星空計畫早期的厚度量測筆記（M-01～M-04，寫到第 03 輪），可作為今天 Z-01～Z-03 退火實驗的編號追溯參考。先跟旁邊剛忙完的阿文聊一下吧！',
            text_en: isMonitor
              ? 'Several similarly named CSV files and a summary spreadsheet are open on screen. Talk to A-Wen right beside you first!'
              : 'An earlier StarSky thickness lab notebook (M-01–M-04, up to Run 03) lies open as an optional traceability reference for today\'s Z-01–Z-03 annealing series. Talk to A-Wen nearby first!'
          }
        ]);
        return;
      }

      if (!c.labRecordsCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: isMonitor ? '儀器電腦（原始讀數檔）' : '選做｜實驗筆記本（M-01～M-04）',
            speaker_en: isMonitor ? 'Instrument PC (Raw Files)' : 'Optional | Lab Notebook (M-01–M-04)',
            portrait: isMonitor ? 'monitor' : 'desk',
            text: !c.m02Linked
              ? '這是早期薄膜厚度量測的選做練習（M-01～M-04），可練習用實驗編號對照原始檔並保留試錯紀錄（不影響今天 Z-01～Z-03 主線進度）。要現在核對並連結 M-02 的原始讀數嗎？'
              : 'M-02 原始檔已連結。要打開筆記繼續完成 M-04 設定與 M-03 留存確認嗎？',
            text_en: !c.m02Linked
              ? 'This optional exercise uses the earlier M-01–M-04 thickness notebook to practice raw-file linking and trial retention (separate from today\'s main Z-01–Z-03 furnace runs). Open it now to link M-02?'
              : 'M-02 raw file is linked. Open the lab notebook now to finish reviewing M-04 and M-03?',
            choices: [
              {
                label: '📓 打開選做實驗筆記（M-01～M-04）',
                label_en: '📓 Open Optional Lab Notebook (M-01–M-04)',
                onSelect: () => openCh4LabRecordsWorkflow(state)
              },
              {
                label: '先等一下',
                label_en: 'Wait a moment',
                onSelect: () => {}
              }
            ]
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: isMonitor ? '儀器電腦（原始讀數檔）' : '選做｜實驗筆記本（M-01～M-04）',
          speaker_en: isMonitor ? 'Instrument PC (Raw Files)' : 'Optional | Lab Notebook (M-01–M-04)',
          portrait: isMonitor ? 'monitor' : 'desk',
          text: 'M-02 已連結至「量測.csv」，M-04（爐溫 400 °C、退火 40 分鐘、M-04_原始讀數.csv）也已補齊存檔，第 03 輪紀錄一併保留。',
          text_en: 'M-02 is linked to measurement.csv, M-04 (400 °C, 40 min anneal, M-04_raw_readings.csv) is logged and saved, and M-03 is preserved.'
        }
      ]);
    }

    function handleCh4Colleague(state) {
      const c = state.ch4;
      c.talkedToAwen = true;
      ctx.refreshHUD();
      window.BS.UI.startDialogue([{
        speaker: '同事 阿文（2F 實驗區）', speaker_en: 'A-Wen (2F Lab)', portrait: 'colleague',
        text: c.experimentsCompleted < 3
          ? '今天比較氧化鋅薄膜的表面粗糙度。先看公開文獻做未摻鎂基準，再試少量摻鎂與不同退火條件。來，走到實驗區上方的退火爐前按 A。'
          : '這個做法讓薄膜平整多了，總算有機會改善一直困擾我們的問題。我查了相關專利，目前沒找到相同的技術手段。團隊決定向智財處申報，先回 2F 值班電腦整理實驗結果和檢索紀錄吧！',
        text_en: c.experimentsCompleted < 3
          ? 'We are comparing the surface roughness of ZnO thin films. Read the public literature card, then run the undoped baseline, a lightly Mg-doped film, and a modified anneal. Press A in front of the furnace at the top of the lab.'
          : 'The smoother film suggests we may have addressed a longstanding problem. My initial search found no identical approach in related patents. We decided to submit an internal request to the IP Office. Organize the results and search notes at the 2F Duty PC.'
      }]);
    }

    function handleCh4Furnace(state) {
      const c = state.ch4;
      if (!c.talkedToAwen || c.experimentsCompleted >= 3) {
        window.BS.UI.startDialogue([{
          speaker: '退火爐', speaker_en: 'Annealing Furnace', portrait: 'monitor',
          text: !c.talkedToAwen ? '先找旁邊的阿文確認今天要做的退火測試。' : '本批退火測試已完成，請到 2F 值班電腦整理紀錄。',
          text_en: !c.talkedToAwen ? 'Ask A-Wen about today’s annealing tests first.' : 'This batch is complete. Organize the records at the 2F Duty PC.'
        }]);
        return;
      }
      window.BS.UI.openAnnealingFurnace(state, (run) => {
        c.annealingResults.push(run);
        c.experimentsCompleted = c.annealingResults.length;
        ctx.advanceTime(2);
        ctx.refreshHUD();
      });
    }

    function finishCh4OrganizationPrompt(state) {
      window.BS.UI.startDialogue([
        {
          speaker: '小安（2F 辦公區）',
          speaker_en: 'Xiao-An (2F Office)',
          portrait: 'player',
          text: '基準量測、條件優化和專利申報資料都順利整理分類好了！來源、範圍、受控位置跟送件界線一清二楚，今天可以安心交班囉！',
          text_en: 'Baseline measurements, condition optimization, and the patent application request materials are all neatly organized and classified! Sources, scopes, controlled locations, and filing boundaries are crystal clear—ready to wrap up today!',
          choices: [
            {
              label: '🏆 填寫第四章交班紀錄並完成本章',
              label_en: '🏆 Complete Ch4 Handover Notes & Finish Chapter',
              onSelect: () => completeCh4Handover(state)
            },
            {
              label: '我再看一下周圍（也可至 2F 值班桌交班）',
              label_en: 'Look around first (or hand over at 2F Duty Desk)',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh4OfficePC(state) {
      if (state.ch4.experimentsCompleted < 3) {
        window.BS.UI.startDialogue([{
          speaker: "值班電腦", speaker_en: "Duty PC", portrait: "monitor",
          text: "先到 2F 量測實驗區和阿文做完實驗，再回來整理資料。",
          text_en: "Finish the experiments with A-Wen in the 2F lab, then return to organize the records."
        }]);
        return;
      }

      window.BS.UI.openChecklistModal(state, {
        onUpdate: () => {
          ctx.advanceTime(3);
          ctx.refreshHUD();
        },
        onAllSaved: () => {
          ctx.refreshHUD();
          finishCh4OrganizationPrompt(state);
        }
      });
      ctx.refreshHUD();
    }

    function handleCh4Qing(state) {
      const c = state.ch4;
      if (!c.organizeCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '同事 小晴（1F 大廳）',
            speaker_en: 'Colleague: Xiao-Qing (1F Lobby)',
            portrait: 'qing',
            text: '嗨小安！我在一樓處理行政文件。阿文正在 2F 實驗區用退火爐做 ZnO:Mg 薄膜測試（Z-01～Z-03），你先上去幫他完成實驗並到 2F 值班電腦整理分類資料吧！',
            text_en: 'Hi Xiao-An! I\'m handling admin paperwork on 1F. A-Wen is running the ZnO:Mg annealing series (Z-01–Z-03) in the 2F Lab—go help him run the tests and organize the records at the 2F Duty PC!'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '同事 小晴（1F 大廳）',
          speaker_en: 'Colleague: Xiao-Qing (1F Lobby)',
          portrait: 'qing',
          text: '哇，星空計畫的三份資料都整理分類完成了嗎？謝謝你們平時就留好編號、來源與保護界線，之後接手或盤點一定超順暢！可以上 2F 值班桌完成第四章交班囉！',
          text_en: 'Oh, you finished organizing all three StarSky records? Thank you for keeping experiment IDs, sources, and protection boundaries so clear—future handovers and audits will be a breeze! Head to the 2F Duty Desk to finish Chapter 4!'
        }
      ]);
    }

    function handleCh4Lead(state) {
      const c = state.ch4;
      let msg = '';
      let msgEn = '';
      if (c.experimentsCompleted < 3) {
        msg = '今天退火爐的三組測試（Z-01～Z-03）做完後，記得用實驗編號將原始檔連回筆記；旁邊的 M-01～M-04 厚度量測筆記也可以選做練習，改善不明顯的試錯紀錄同樣要保留，當作獨立研發憑證。';
        msgEn = 'After running today\'s three furnace tests (Z-01–Z-03), link raw files via experiment IDs. You can also try the optional M-01–M-04 thickness notebook nearby—retaining low-gain trials helps document independent R&D.';
      } else if (!c.organizeCompleted) {
        msg = '整理清單時，同一個研究計畫要分區存放一般紀錄（Z-01 公開基準）、受控資料夾（Z-02／Z-03 優化條件）與專利申報文件區；完整機密數值留在受控資料夾，並核對實際送件與未送件界線。';
        msgEn = 'When organizing the inventory, separate general logs (Z-01 public baseline), controlled folders (Z-02/Z-03 optimization), and internal patent request files—keeping full numeric secrets controlled and marking filing boundaries clearly.';
      } else {
        msg = '這次星空計畫的紀錄整理與分類做得非常紮實，編號可追溯、公開與保密界線也清清楚楚。可以到值班桌完成第四章交班囉！';
        msgEn = 'The StarSky recordkeeping and classification are rock solid—every run is traceable and protection boundaries are crystal clear. You can finish Chapter 4 handover at the Duty Desk!';
      }

      window.BS.UI.startDialogue([
        {
          speaker: '負責人 阿明組長（2F 辦公區）',
          speaker_en: 'Lead: Team Lead A-Ming (2F Office)',
          portrait: 'lead',
          text: msg,
          text_en: msgEn
        }
      ]);
    }

    function handleCh4DutyDesk(state) {
      if (state.handoverDone) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（第四章交班紀錄）',
            speaker_en: '2F Duty Desk (Ch4 Handover Log)',
            portrait: 'desk',
            text: '第四章「研發資料整理」已經完成交班！要重新檢視通關畫面，還是再玩一次呢？',
            text_en: 'Chapter 4 "R&D Records Organization" handover completed! Review the clearance screen or replay?',
            choices: [
              {
                label: '🏆 重新檢視通關畫面與交班紀錄',
                label_en: '🏆 Review clearance screen & handover notes',
                onSelect: () => {
                  const result = window.BS.State.evaluateChapter4Handover(state);
                  window.BS.UI.openClearScreen(result, {
                    onReplay: () => ctx.restartChapter(),
                    onReturnMenu: () => ctx.returnToMenu(),
                    onStartChapter: (ch) => ctx.startChapter(ch)
                  });
                }
              },
              {
                label: '🔄 再玩一次第四章',
                label_en: '🔄 Replay Chapter 4',
                onSelect: () => ctx.restartChapter()
              },
              {
                label: '🏠 返回首頁選單',
                label_en: '🏠 Return to Main Menu',
                onSelect: () => ctx.returnToMenu()
              },
              {
                label: '先取消',
                label_en: 'Cancel',
                onSelect: () => {}
              }
            ]
          }
        ]);
        return;
      }

      const c = state.ch4;
      if (!c.organizeCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（第四章交班）',
            speaker_en: '2F Duty Desk (Ch4 Handover)',
            portrait: 'desk',
            text: '請先到旁邊的 2F 值班電腦，把星空計畫三份研發資料逐一分類並建進清單喔！',
            text_en: 'Please head to the 2F Duty PC nearby to classify and catalog all four StarSky records first!'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '2F 值班桌（第四章交班）',
          speaker_en: '2F Duty Desk (Ch4 Handover)',
          portrait: 'desk',
          text: '三份星空計畫研發資料都已整理分類完成！要現在填寫第四章交班紀錄並過關嗎？',
          text_en: 'The lab notebook and all four StarSky records are neatly organized and classified! Fill in Chapter 4 handover notes and finish now?',
          choices: [
            {
              label: '✍ 填寫第四章交班紀錄並完成本章',
              label_en: '✍ Complete Ch4 Handover Notes & Finish Chapter',
              onSelect: () => completeCh4Handover(state)
            },
            {
              label: '先不交班',
              label_en: 'Do not hand over yet',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    // =========================================================================
    // CHAPTER 3 (Internal 5): 這份文件要怎麼標？
    // =========================================================================
    function playCh5Intro() {
      window.BS.UI.startDialogue([
        {
          speaker: '值班備忘錄（2F 辦公區）',
          speaker_en: 'Duty Memo (2F Office)',
          portrait: 'desk',
          text: '下午 4:00，例行文件定稿與歸檔時間。同事阿文剛整理好本週產出的三份研究與活動文件，準備依規定標示並各歸其位；待會小晴也會來領用相關資料。',
          text_en: '4:00 PM — Routine document finalization & filing check. Colleague A-Wen has compiled 3 newly finalized files ready for labeling and proper storage; Xiao-Qing will drop by shortly to pick up what she needs.'
        },
        {
          speaker: '阿文（同事）',
          speaker_en: 'A-Wen (Colleague)',
          portrait: 'colleague',
          text: '小安！這三份文件剛定稿，各份內容和用途都不太一樣。平常產出或定稿的當下就該先做好機密分級與顯著標示，並各自妥善歸位，這樣日後不論誰來取用（像等一下小晴要來拿資料）都才不會誤判或外流！',
          text_en: 'Xiao-An! These 3 files were just finalized, and each serves a different purpose. Newly finished documents must be classified, labeled conspicuously right away, and stored properly—so anyone using them later (like Xiao-Qing shortly) never mis-handles or leaks them!'
        },
        {
          speaker: '小安（值班研究助理）',
          speaker_en: 'Xiao-An (Duty Research Assistant)',
          portrait: 'player',
          text: '沒問題！我們先打開 2F 值班電腦逐份判定標示並預覽位置，標好之後再親手把它們分別存進加密資料夾、鎖入防火公文櫃與張貼到 1F 大廳公布欄，最後跟小晴核對一次！',
          text_en: 'Got it! First we will review contents & purposes on 2F Duty PC to label each conspicuously, then place each in its proper spot—encrypted folder, locked filing cabinet, and 1F Lobby bulletin—and check in with Xiao-Qing!'
        }
      ], () => {
        ctx.refreshHUD();
      });
    }

    function completeCh5Handover(state) {
      state.handoverDone = true;
      state.timeMinutes = Math.max(state.timeMinutes, 16 * 60 + 20);
      ctx.refreshHUD();
      const result = window.BS.State.evaluateChapter5Handover(state);
      if (window.BS.Analytics) {
        window.BS.Analytics.trackChapterComplete(state);
      }
      if (result.hasRisk) {
        window.BS.Audio.alert();
      } else {
        window.BS.Audio.fanfare();
      }
      window.BS.UI.openClearScreen(result, {
        onReplay: () => ctx.restartChapter(),
        onReturnMenu: () => ctx.returnToMenu(),
        onStartChapter: (ch) => ctx.startChapter(ch)
      });
    }

    function handleCh5Colleague(state) {
      const c = state.ch5;
      const cu = c.custody || {};
      if (!c.markingCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '阿文（同事）',
            portrait: 'colleague',
            text: '這三份剛定稿的文件分別是：成果發表會活動海報、量測調校方法內部簡報，以及關鍵樣品量測原始紙本手稿。定稿當下就得先做好機密標示，我們打開工作台逐份確認吧！',
            text_en: 'These three newly finalized files are: Event Poster, Tuning Methods Deck, and Raw Sample Paper Log. Every file needs proper labeling upon finalization—let us open the workbench!',
            choices: [
              {
                label: '🏷️ 打開文件標示與版面預覽工作台',
                label_en: '🏷️ Open Document Labeling & Layout Preview Workbench',
                onSelect: () => {
                  window.BS.UI.openMarkingModal(state, {
                    onProgress: () => {
                      ctx.refreshHUD();
                    },
                    onCompleted: () => {
                      ctx.refreshHUD();
                      window.BS.UI.showToast('🎉 三份文件標示已完成！請依標示完成空間歸位保管（電腦加密／公文櫃上鎖／1F 張貼）。', false, 5200);
                    }
                  });
                }
              },
              {
                label: '等一下再看',
                label_en: 'Check later',
                onSelect: () => {}
              }
            ]
          }
        ]);
        return;
      }

      if (!window.BS.State.isCh5CustodyComplete(state)) {
        const pendingCustody = [];
        if (!cu.slidesStored) pendingCustody.push('於 2F 值班電腦將機密簡報存入加密受控資料夾');
        if (!cu.paperLocked) pendingCustody.push('到 2F 組長室旁的防火公文櫃將紙本手稿上鎖登錄');
        if (!cu.posterPosted) pendingCustody.push('下樓至 1F 大廳形象區公布欄張貼公開活動海報');
        const pendingCustodyEn = [];
        if (!cu.slidesStored) pendingCustodyEn.push('Store Confidential Slides in encrypted folder on 2F Duty PC');
        if (!cu.paperLocked) pendingCustodyEn.push('Lock stamped Paper Log in 2F Fireproof Cabinet');
        if (!cu.posterPosted) pendingCustodyEn.push('Post Event Poster on 1F Lobby Bulletin Board');

        window.BS.UI.startDialogue([
          {
            speaker: '阿文（同事）',
            portrait: 'colleague',
            text: `三份文件的標示都標妥了！接下來要把「標示」真正落實成「保管行動」，免得標了卻還散放在桌面或開放資料夾：\n• ${pendingCustody.join('\n• ')}`,
            text_en: `All three labels are set! Now turn those labels into real storage actions so nothing is left unsecured:\n• ${pendingCustodyEn.join('\n• ')}`
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '阿文（同事）',
          portrait: 'colleague',
          text: '標示完成又各歸其位——海報貼去 1F 大廳、簡報鎖進加密資料夾、紙本手稿也鎖進 2F 公文櫃落實桌面淨空！趕快跟辦公區的小晴確認領用與分享原則吧！',
          text_en: 'Labeled and properly stored—poster on 1F Lobby wall, slides in encrypted folder, paper log locked in 2F cabinet with a clean desk! Check in with Xiao-Qing in 2F office now!'
        }
      ]);
    }

    function handleCh5OfficePC(state) {
      const c = state.ch5;
      const cu = c.custody || {};
      const choices = [
        {
          label: c.markingCompleted
            ? '🏷️ 重新檢視文件標示與版面預覽工作台'
            : '🏷️ 進入文件標示與版面預覽工作台',
          label_en: c.markingCompleted
            ? '🏷️ Review Document Labeling Workbench'
            : '🏷️ Enter Document Labeling & Layout Preview Workbench',
          onSelect: () => {
            window.BS.UI.openMarkingModal(state, {
              onProgress: () => {
                ctx.refreshHUD();
              },
              onCompleted: () => {
                ctx.refreshHUD();
                window.BS.UI.showToast('🎉 三份文件標示已完成！請依標示完成空間歸位保管（電腦加密／公文櫃上鎖／1F 張貼）。', false, 5200);
              }
            });
          }
        }
      ];

      if (c.markingCompleted && !cu.slidesStored) {
        choices.push({
          label: '🔒 將「調校方法內部簡報（機密）」存入加密受控資料夾（僅限專案授權成員）',
          label_en: '🔒 Store Confidential Tuning Deck in Encrypted Controlled Folder (Team Only)',
          onSelect: () => {
            cu.slidesStored = true;
            ctx.advanceTime(2);
            ctx.refreshHUD();
            window.BS.Audio.success();
            window.BS.UI.showToast('✅ 已將機密簡報存入 2F 加密受控資料夾，僅專案授權成員可存取！', false, 4200);
            window.BS.UI.startDialogue([
              {
                speaker: '小安（2F 值班電腦）',
                speaker_en: 'Xiao-An (2F Duty PC)',
                portrait: 'pc',
                text: '已將標示【機密】的「StarSky_儀器調校與最佳化參數流程.pptx」移入加密受控資料夾，權限設為僅限專案核心成員存取，避免一般共用區誤轉傳！',
                text_en: 'Moved the CONFIDENTIAL "StarSky_Instrument_Tuning_and_Parameters.pptx" into the encrypted controlled folder, restricted to authorized project members only!'
              }
            ]);
          }
        });
        choices.push({
          label: '🌐 先放進全實驗室開放共用資料夾，方便其他組或訪客隨時下載',
          label_en: '🌐 Drop into Open Lab Shared Folder so anyone can download anytime',
          onSelect: () => {
            window.BS.Audio.alert();
            window.BS.UI.startDialogue([
              {
                speaker: '2F 值班電腦（權限警示）',
                speaker_en: '2F Duty PC (Access Warning)',
                portrait: 'alert',
                text: '⚠️ 這份簡報剛才已判定為【機密】，內含未公開調校參數！若放進無門檻的開放共用資料夾，就算封面標了機密，也等於欠缺「合理保密措施」的實質存取控管。請改存進加密受控資料夾！',
                text_en: '⚠️ This deck is marked CONFIDENTIAL and holds undisclosed tuning parameters! Placing it in an open shared folder undermines Reasonable Confidentiality Measures despite its label. Store it in the encrypted folder instead!'
              }
            ], () => handleCh5OfficePC(state));
          }
        });
      }

      choices.push({
        label: '離開電腦',
        label_en: 'Leave computer',
        onSelect: () => {}
      });

      let pcMsg = '螢幕開啟「文件機密標示與版面預覽工作台」。可逐份檢視文件內容、用途與機密標示決策，並即時預覽簡報封面／頁腳或紙本首頁印記。';
      let pcMsgEn = 'The screen displays the "Document Labeling & Layout Preview Workbench". Inspect contents, purposes, and labeling decisions with live layout previews.';
      if (c.markingCompleted && !cu.slidesStored) {
        pcMsg = '三份文件都已完成標示！接下來請透過值班電腦，將標示為【機密】的「調校方法內部簡報」存入正確的數位保存位置。';
        pcMsgEn = 'All 3 documents are labeled! Next, store the CONFIDENTIAL "Tuning Methods Deck" in the proper digital repository here on Duty PC.';
      } else if (c.markingCompleted && cu.slidesStored) {
        pcMsg = '✅「調校方法內部簡報」已存入加密受控資料夾！你也可再次檢視標示工作台預覽。';
        pcMsgEn = '✅ The Confidential Tuning Deck is secured in the encrypted controlled folder! You may also review the labeling workbench again.';
      }

      window.BS.UI.startDialogue([
        {
          speaker: '2F 值班電腦',
          portrait: 'monitor',
          text: pcMsg,
          text_en: pcMsgEn,
          choices
        }
      ]);
    }

    function handleCh5FilingCabinet(state) {
      const c = state.ch5;
      const cu = c.custody || {};
      if (!c.markingCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 防火公文櫃',
            speaker_en: '2F Fireproof Filing Cabinet',
            portrait: 'desk',
            text: '上鎖管制的 2F 防火公文櫃。請先到 2F 值班電腦完成三份文件的機密標示判定（特別是確認紙本手稿首頁加蓋機密紅章與管制編號），再回來歸檔上鎖！',
            text_en: 'Locked 2F fireproof filing cabinet. Complete the labeling decisions for all 3 files at 2F Duty PC first (including stamping the paper manuscript), then return here to lock it away!'
          }
        ]);
        return;
      }

      if (cu.paperLocked) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 防火公文櫃',
            speaker_en: '2F Fireproof Filing Cabinet',
            portrait: 'desk',
            text: '✅ 蓋有「【機密】CONFIDENTIAL · 管制編號 CS-DOC-2026-03」紅章的原始紙本手稿已安全鎖入 2F 防火公文櫃，借閱清冊已完成登錄，辦公桌面保持淨空！',
            text_en: '✅ The paper manuscript stamped "CONFIDENTIAL · Control No: CS-DOC-2026-03" is locked inside the 2F fireproof cabinet and logged in the registry. Clean-desk policy enforced!'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '2F 防火公文櫃',
          speaker_en: '2F Fireproof Filing Cabinet',
          portrait: 'desk',
          text: '手上的紙本實驗紀錄手稿已在首頁加蓋【機密】紅章與管制編號（CS-DOC-2026-03）。這份記載未公開低溫量測原始數據的文件該如何實體保管？',
          text_en: 'The paper lab manuscript now bears a red CONFIDENTIAL stamp & control number (CS-DOC-2026-03). How should this physical record of unpublished cryogenic raw data be stored?',
          choices: [
            {
              label: '🔒 鎖入 2F 防火公文櫃並於借閱清冊登錄（落實桌面淨空）',
              label_en: '🔒 Lock in 2F Fireproof Filing Cabinet & log in registry (Clean-desk policy)',
              onSelect: () => {
                cu.paperLocked = true;
                ctx.advanceTime(2);
                ctx.refreshHUD();
                window.BS.Audio.stamp();
                window.BS.UI.showToast('✅ 已將機密紙本手稿鎖入 2F 防火公文櫃並完成登記！', false, 4200);
                window.BS.UI.startDialogue([
                  {
                    speaker: '小安（2F 防火公文櫃）',
                    speaker_en: 'Xiao-An (2F Fireproof Cabinet)',
                    portrait: 'player',
                    text: '喀嚓上鎖！原始紙本手稿已鎖進 2F 防火公文櫃並在清冊登記管制編號，以後誰想借閱都必須簽借並準時歸還，桌面上也保持淨空！',
                    text_en: 'Locked tight! The paper manuscript is secured in the 2F fireproof cabinet under its control number—any future loan requires registry sign-out, and our desks remain clean!'
                  }
                ]);
              }
            },
            {
              label: '📄 先平放在共用辦公桌面上，方便大家隨時翻閱、下週再收',
              label_en: '📄 Leave it on the shared office desk for convenience until next week',
              onSelect: () => {
                window.BS.Audio.alert();
                window.BS.UI.startDialogue([
                  {
                    speaker: '2F 防火公文櫃（實體保密提醒）',
                    speaker_en: '2F Fireproof Cabinet (Physical Security Alert)',
                    portrait: 'alert',
                    text: '⚠️ 紙本即使蓋了機密紅章，若放任散落在開放桌面無人看管，來往人員或訪客都可能翻拍窺見原始數據，難以構成「合理保密措施」！請確實鎖入公文櫃。',
                    text_en: '⚠️ Even with a red Confidential stamp, leaving raw data on an open desk risks casual viewing or photography, failing Reasonable Confidentiality Measures! Lock it inside the cabinet.'
                  }
                ], () => handleCh5FilingCabinet(state));
              }
            },
            {
              label: '等一下再收',
              label_en: 'Handle later',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh5LobbyBoard(state) {
      const c = state.ch5;
      const cu = c.custody || {};
      if (!c.markingCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '1F 大廳形象區公布欄',
            speaker_en: '1F Lobby Bulletin Board',
            portrait: 'reception',
            text: '1F 大廳形象區公布欄。請先回 2F 值班電腦確認三份文件的機密等級與用途（確認「活動海報」不含未公開自研技術），再拿下來張貼宣傳！',
            text_en: '1F Lobby Bulletin Board. First verify confidentiality levels & purposes for all 3 files at 2F Duty PC (confirming the Event Poster has no undisclosed know-how), then bring it down to post!'
          }
        ]);
        return;
      }

      if (cu.posterPosted) {
        window.BS.UI.startDialogue([
          {
            speaker: '1F 大廳形象區公布欄',
            speaker_en: '1F Lobby Bulletin Board',
            portrait: 'poster',
            text: '✅ 確認為【一般／公開】的「星空計畫研發成果發表交流會」活動海報已美觀地張貼於 1F 大廳形象區公布欄，歡迎外部產學界訪客閱覽報名！',
            text_en: '✅ The PUBLIC "StarSky Project Presentation Symposium" poster is neatly posted on the 1F Lobby Bulletin Board for visiting researchers and partners!'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '1F 大廳形象區公布欄',
          speaker_en: '1F Lobby Bulletin Board',
          portrait: 'poster',
          text: '已確認「星空計畫研發成果發表交流會」活動海報無任何未公開自研技術，並維持乾淨的【一般／公開】宣傳版面。要現在張貼到大廳公布欄嗎？',
          text_en: 'Verified that the "StarSky Symposium Event Poster" contains no undisclosed know-how and maintains a clean PUBLIC layout. Post it on the 1F Lobby Bulletin Board now?',
          choices: [
            {
              label: '📌 張貼公開活動海報於 1F 大廳形象區公布欄',
              label_en: '📌 Post the Public Event Poster on 1F Lobby Bulletin Board',
              onSelect: () => {
                cu.posterPosted = true;
                ctx.advanceTime(2);
                ctx.refreshHUD();
                window.BS.Audio.success();
                window.BS.UI.showToast('✅ 已將公開活動海報張貼於 1F 大廳形象區公布欄！', false, 4000);
                window.BS.UI.startDialogue([
                  {
                    speaker: '小安（1F 大廳公布欄）',
                    speaker_en: 'Xiao-An (1F Lobby Bulletin)',
                    portrait: 'poster',
                    text: '海報張貼完成！不對公開宣傳品濫標機密，才能讓活動順利對外推廣，同時凸顯真正機密文件標示的嚴肅性！',
                    text_en: 'Poster mounted! Avoiding over-classification on public outreach materials lets events proceed smoothly while preserving the seriousness of real Confidential markings!'
                  }
                ]);
              }
            },
            {
              label: '先暫緩',
              label_en: 'Wait a moment',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh5Lead(state) {
      window.BS.UI.startDialogue([
        {
          speaker: '負責人 阿明組長',
          portrait: 'lead',
          text: '小安，文件標示與標管合一是營業秘密合理保密措施非常關鍵的一環！\n\n' +
            '原則很明確：\n' +
            '① 定稿即標：文件在日常產出／定稿當下就應依內容判斷（純公開海報不濫標），不必等交接才補標。\n' +
            '② 顯著標示：含未公開 know-how 的電子簡報，應於封面與每頁頁腳標註機密；紙本應於首頁加蓋機密紅章與編號。\n' +
            '③ 各歸其位：電子機密入加密受控資料夾、紙本鎖入 2F 公文櫃；標示讓經手人知道怎麼處理，分享前仍要確認對象及權限！',
          text_en: 'Xiao-An, document labeling and matching custody are critical to Reasonable Confidentiality Measures!\n\n' +
            'Key principles:\n' +
            '① Label Upon Finalization: Classify files right when finalized (never over-classify public posters), never wait until handover.\n' +
            '② Prominent Placement: Mark confidential decks on title cover & slide footers; stamp paper logs with red seal & control number on cover.\n' +
            '③ Matching Custody: Store confidential decks in encrypted folders & lock paper logs in 2F cabinet. Labels guide handlers—always verify recipient & permissions before sharing!'
        }
      ]);
    }

    function handleCh5Qing(state) {
      const c = state.ch5;
      const cu = c.custody || {};
      if (!c.markingCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '小安，我等一下要來領用這週的成果海報、調校簡報跟紙本紀錄！請你們在定稿當下先做好三份文件的機密標示並各自歸位，這樣我拿取使用時才能一眼辨識保管規範，不至於誤傳！',
            text_en: 'Xiao-An, I will be picking up this week\'s event poster, tuning deck, and paper log shortly! Please complete the Confidentiality Labels and store each file properly first—so anyone accessing them knows the custody rules right away!'
          }
        ]);
        return;
      }

      if (!window.BS.State.isCh5CustodyComplete(state)) {
        const missingZh = [];
        const missingEn = [];
        if (!cu.slidesStored) {
          missingZh.push('2F 值班電腦：將機密「調校方法內部簡報」存入加密受控資料夾');
          missingEn.push('2F Duty PC: Store Confidential Tuning Deck in encrypted controlled folder');
        }
        if (!cu.paperLocked) {
          missingZh.push('2F 防火公文櫃（組長室旁）：將蓋好紅章的「紙本手稿」上鎖登記並保持桌面淨空');
          missingEn.push('2F Fireproof Cabinet (near Lead Office): Lock & log stamped Paper Log');
        }
        if (!cu.posterPosted) {
          missingZh.push('1F 大廳形象區公布欄：張貼已確認可公開的「活動海報」');
          missingEn.push('1F Lobby Bulletin Board: Post the verified Public Event Poster');
        }
        window.BS.UI.startDialogue([
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: `三份文件的機密標示我都看過了，標在封面、頁腳跟首頁紅章都非常顯眼！不過「光貼標籤還不夠」，還沒放到對應位置的檔案容易在桌面或開放區外流：\n• ${missingZh.join('\n• ')}\n\n請先把它們各歸其位，再回來跟我確認喔！`,
            text_en: `I checked all three labels—cover, footers, and cover red stamp are super clear! However, labels alone are not enough if files sit unsecured:\n• ${missingEn.join('\n• ')}\n\nPlace each in its proper spot first, then check back with me!`
          }
        ]);
        return;
      }

      if (!c.verifiedWithQing) {
        window.BS.UI.startDialogue([
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '太棒了，我剛剛依序核對完你們的日常標示與空間歸位成果：',
            text_en: 'Awesome! I just verified all three files—both their labels and where you placed them:'
          },
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '①【活動海報】：標示【公開／一般】且無未公開自研技術，你們已經漂亮張貼在 1F 大廳形象區公布欄了，等一下來賓就能直接掃碼報名！',
            text_en: '① [Event Poster]: Marked PUBLIC with zero undisclosed know-how and already posted cleanly on the 1F Lobby Bulletin Board—guests can scan and register right away!'
          },
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '②【調校方法內部簡報】：封面和每頁頁腳都標著【機密】，也已存入 2F 加密受控資料夾！我在授權清單內可正常開啟查閱；日後若有外部合作廠商想要索取，我會先向阿明組長確認 NDA 與授權範圍，絕不私自轉發！',
            text_en: '② [Tuning Methods Deck]: Labeled CONFIDENTIAL on cover & slide footers and secured inside the 2F encrypted folder! I can access it as an authorized member; if external partners ask for it, I will check NDA & authorization scope with Team Lead A-Ming first!'
          },
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '③【原始紙本手稿】：首頁蓋了醒目「機密」紅章與管制編號，而且你們已經立刻鎖進 2F 防火公文櫃並在清冊登記、維持桌面淨空！日後團隊同仁借閱都會比照登記辦理。',
            text_en: '③ [Paper Manuscript]: Red CONFIDENTIAL stamp & control number on cover, already locked in the 2F fireproof cabinet with clean-desk policy & registry sign-out enforced!'
          },
          {
            speaker: '接手同事 小晴',
            portrait: 'qing',
            text: '總結來說：\n「標示讓接手人知道怎麼處理，分享前仍要確認對象及權限。」',
            text_en: 'In summary:\n"Labels inform handlers how to treat materials; always verify recipient and permissions before sharing."'
          }
        ], () => {
          c.verifiedWithQing = true;
          ctx.refreshHUD();
          window.BS.UI.startDialogue([
            {
              speaker: '接手同事 小晴',
              portrait: 'qing',
              text: '標示與保管歸位全部核對完成！你可以直接向我結案交班，或是回 2F 值班桌填寫交班紀錄簿！',
              text_en: 'Labeling and storage verification complete! You can wrap up handover directly with me, or return to 2F Duty Desk to log handover notes!',
              choices: [
                {
                  label: '✍ 現在完成第三章交班',
                  label_en: '✍ Complete Chapter 3 handover now',
                  onSelect: () => completeCh5Handover(state)
                },
                {
                  label: '回 2F 值班桌交班',
                  label_en: 'Return to 2F Duty Desk for handover',
                  onSelect: () => {}
                }
              ]
            }
          ]);
        });
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '接手同事 小晴',
          portrait: 'qing',
          text: '三份文件我都確認依標示妥善保管了！記得核心守則：「標示讓接手人知道怎麼處理，分享前仍要確認對象及權限。」隨時可完成交班喔！',
          text_en: 'All three documents are verified and properly stored per their labels! Remember: "Labels inform handlers how to treat materials; always verify recipient and permissions before sharing." Ready for handover anytime!',
          choices: [
            {
              label: '✍ 填寫交班紀錄並完成第三章',
              label_en: '✍ Fill in handover notes & complete Chapter 3',
              onSelect: () => completeCh5Handover(state)
            },
            {
              label: '先不交班',
              label_en: 'Do not hand over yet',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function handleCh5DutyDesk(state) {
      const c = state.ch5;
      if (state.handoverDone) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（第三章交班）',
            portrait: 'desk',
            text: '第三章「這份文件要怎麼標？」已經完成交班！要重新檢視交班紀錄，還是再挑戰一次呢？',
            text_en: 'Chapter 3 "How Should This Document Be Labeled?" handover completed! Review handover notes, or challenge this chapter again?',
            choices: [
              {
                label: '🏆 重新檢視通關畫面與交班紀錄',
                label_en: '🏆 Review clearance screen & handover notes',
                onSelect: () => {
                  const result = window.BS.State.evaluateChapter5Handover(state);
                  window.BS.UI.openClearScreen(result, {
                    onReplay: () => ctx.restartChapter(),
                    onReturnMenu: () => ctx.returnToMenu(),
                    onStartChapter: (ch) => ctx.startChapter(ch)
                  });
                }
              },
              {
                label: '🔄 再玩一次第三章',
                label_en: '🔄 Replay Chapter 3',
                onSelect: () => ctx.restartChapter()
              },
              {
                label: '🏠 返回首頁選單',
                label_en: '🏠 Return to Main Menu',
                onSelect: () => ctx.returnToMenu()
              },
              {
                label: '先取消',
                label_en: 'Cancel',
                onSelect: () => {}
              }
            ]
          }
        ]);
        return;
      }

      if (!c.markingCompleted) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（第三章交班）',
            portrait: 'desk',
            text: '三份文件尚未完成標示喔！請先和 2F 的阿文或操作旁邊的 2F 值班電腦，逐份判定活動海報、調校簡報與紙本手稿的機密標示。',
            text_en: 'The three documents have not been labeled yet! Please work with A-Wen on 2F or use the adjacent Duty PC to determine Confidentiality Labels for the poster, presentation, and manuscript.'
          }
        ]);
        return;
      }

      if (!window.BS.State.isCh5CustodyComplete(state)) {
        const cu = c.custody || {};
        const pendingZh = [];
        const pendingEn = [];
        if (!cu.slidesStored) {
          pendingZh.push('2F 值班電腦：將機密簡報存入加密受控資料夾');
          pendingEn.push('2F Duty PC: Store Confidential Slides in encrypted folder');
        }
        if (!cu.paperLocked) {
          pendingZh.push('2F 防火公文櫃（組長室旁）：將紙本手稿鎖入公文櫃');
          pendingEn.push('2F Fireproof Cabinet: Lock stamped Paper Log away');
        }
        if (!cu.posterPosted) {
          pendingZh.push('1F 大廳形象區公布欄：張貼公開活動海報');
          pendingEn.push('1F Lobby Bulletin: Post Public Event Poster');
        }
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（第三章交班）',
            portrait: 'desk',
            text: `⚠ 三份文件雖已標示，但尚未全數歸位保管！還有：\n• ${pendingZh.join('\n• ')}\n\n確定要先直接交班，還是先完成歸位保管並向小晴確認呢？`,
            text_en: `⚠ All 3 documents are labeled, but not all are stored in their proper places yet!\n• ${pendingEn.join('\n• ')}\n\nHand over now anyway, or finish proper storage and verify with Xiao-Qing first?`,
            choices: [
              {
                label: '先去完成空間歸位與小晴確認（推薦）',
                label_en: 'Put each item in its proper place and check with Xiao-Qing first (recommended)',
                onSelect: () => {}
              },
              {
                label: '✍ 直接結案交班（紀錄尚有未歸位缺口）',
                label_en: '✍ Complete handover now (Log incomplete storage gaps)',
                onSelect: () => completeCh5Handover(state)
              }
            ]
          }
        ]);
        return;
      }

      if (!c.verifiedWithQing) {
        window.BS.UI.startDialogue([
          {
            speaker: '2F 值班桌（第三章交班）',
            portrait: 'desk',
            text: '三份文件都已標示並歸位保管了！請先找辦公區的領用同事小晴核對一次現場保管結果與分享原則，即可完成交班。',
            text_en: 'All three documents are labeled and stored properly! Please check in with Xiao-Qing in the office to verify custody and sharing rules before completing handover.'
          }
        ]);
        return;
      }

      window.BS.UI.startDialogue([
        {
          speaker: '2F 值班桌（第三章交班）',
          portrait: 'desk',
          text: '日常文件標示與空間歸位保管精準落實，小晴也已核對並確認對外分享規範！要現在完成第三章交班嗎？',
          text_en: 'You labeled the documents and put each item in its proper place. Xiao-Qing has also confirmed the sharing rules. Complete the Chapter 3 handover now?',
          choices: [
            {
              label: '✍ 填寫第三章交班紀錄並完成本章',
              label_en: '✍ Fill in handover notes & complete chapter',
              onSelect: () => completeCh5Handover(state)
            },
            {
              label: '先不交班',
              label_en: 'Do not hand over yet',
              onSelect: () => {}
            }
          ]
        }
      ]);
    }

    function interactCh5(state, target) {
      switch (target.id) {
        case 'npc_colleague':
          handleCh5Colleague(state);
          break;
        case 'npc_qing':
          handleCh5Qing(state);
          break;
        case 'npc_lead':
          handleCh5Lead(state);
          break;
        case 'pc':
          handleCh5OfficePC(state);
          break;
        case 'duty_desk':
          handleCh5DutyDesk(state);
          break;
        default:
          break;
      }
    }

    return {
      playIntro,
      interact
    };
  }

  window.BS.Story = {
    createStoryController
  };
})();
