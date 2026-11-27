let totalMessages = 0, messagesLimit = 0, nickColor = "user", removeSelector, addition, customNickColor, channelName,
    provider;

let animationIn = 'bounceIn';
let animationOut = 'bounceOut';
let hideAfter = 60;
let hideCommands = "no";
let ignoredUsers = [];
let previousSender = "";
let mergeMessages = false;

// ======================================================
// CONFIGURAÇÃO DOS DELIMITADORES E EMOTES
// ======================================================

const EFFECT_DELIMITERS = {
    "#~": "wave",
    "#@": "rainbow",

    // Emotes que alternam os efeitos:
    "jaad31WAVE": "wave"
};


// ======================================================
// EVENTOS DO WIDGET
// ======================================================

window.addEventListener('onEventReceived', function (obj) {

    if (obj.detail.event.listener === 'widget-button') {

        if (obj.detail.event.field === 'testMessage') {

            let emulated = new CustomEvent("onEventReceived", {
                detail: {
                    listener: "message",
                    event: {
                        service: "twitch",
                        data: {
                            time: Date.now(),

                            tags: {
                                "badge-info": "",
                                badges: "moderator/1,partner/1",
                                color: "#5B99FF",
                                "display-name": "StreamElements",
                                flags: "",
                                id: "43285909-412c-4eee-b80d-89f72ba53142",
                                mod: "1",
                                "room-id": "85827806",
                                subscriber: "0",
                                "tmi-sent-ts": "1579444549265",
                                turbo: "0",
                                "user-id": "100135110",
                                "user-type": "mod"
                            },

                            nick: channelName,
                            userId: "100135110",
                            displayName: channelName,
                            displayColor: "#5B99FF",

                            badges: [{
                                type: "moderator",
                                version: "1",
                                url: "https://static-cdn.jtvnw.net/badges/v1/3267646d-33f0-4b17-b3df-f923a41db1d0/3",
                                description: "Moderator"
                            }],

                            channel: channelName,

                            text: "Texto normal!  #~texto com wave!  #@texto  com @ wave e rainbow#@ texto apenas wave#~ texto normal jaad31WAVE texto com wave!",

                            isAction: false,

                            emotes: [
                                {
                                    type: "twitch",
                                    name: "jaad31WAVE",
                                    id: "123456",
                                    gif: false,
                                    urls: {
                                        1: "https://static-cdn.jtvnw.net/emoticons/v2/123456/default/dark/1.0",
                                        2: "https://static-cdn.jtvnw.net/emoticons/v2/123456/default/dark/2.0",
                                        4: "https://static-cdn.jtvnw.net/emoticons/v2/123456/default/dark/3.0"
                                    },
                                    start: 0,
                                    end: 0
                                }
                            ],

                            msgId: "43285909-412c-4eee-b80d-89f72ba53142"
                        }
                    }
                }
            });

            window.dispatchEvent(emulated);
        }

        return;
    }

    if (obj.detail.listener === "delete-message") {
        const msgId = obj.detail.event.msgId;
        $(`[data-msgid=${msgId}]`).remove();
        return;

    } else if (obj.detail.listener === "delete-messages") {
        const sender = obj.detail.event.userId;
        $(`.message-row[data-sender=${sender}]`).remove();
        return;
    }

    if (obj.detail.listener !== "message") return;

    let data = obj.detail.event.data;

    if (data.text.startsWith("!") && hideCommands === "yes") return;
    if (ignoredUsers.indexOf(data.nick) !== -1) return;

    let message = attachEmotes(data);

    let badges = "", badge;

    if (provider === 'mixer') {
        data.badges.push({url: data.avatar});
    }

    for (let i = 0; i < data.badges.length; i++) {
        badge = data.badges[i];
        badges += `<img alt="" src="${badge.url}" class="badge ${badge.type}-icon"> `;
    }

    let username = data.displayName;

    if (nickColor === "user") {

        const color = data.displayColor !== "" ? data.displayColor : "#" + (md5(username).slice(26));

        const aftername = `<span style="color:white">:<span style="color:#9146FF">t</span>\$</span>`;

        username = `<span class="user-name" style="color:${color}">${username}</span>${aftername}`;

    } else if (nickColor === "custom") {

        const color = customNickColor;
        username = `<span style="color:${color}">${username}</span>`;

    } else if (nickColor === "remove") {

        username = '';
    }

    addMessage(username, badges, message, data.isAction, data.userId, data.msgId);

    previousSender = data.userId;
});


// ======================================================
// CARREGAMENTO DO WIDGET
// ======================================================

window.addEventListener('onWidgetLoad', function (obj) {

    const fieldData = obj.detail.fieldData;

    animationIn = fieldData.animationIn;
    animationOut = fieldData.animationOut;
    hideAfter = fieldData.hideAfter;
    messagesLimit = fieldData.messagesLimit;
    nickColor = fieldData.nickColor;
    customNickColor = fieldData.customNickColor;
    hideCommands = fieldData.hideCommands;

    channelName = obj.detail.channel.username;

    mergeMessages = fieldData.mergeMessages === "yes";

    fetch('https://api.streamelements.com/kappa/v2/channels/' + obj.detail.channel.id + '/')
        .then(response => response.json())
        .then((profile) => {
            provider = profile.provider;
        });

    if (fieldData.alignMessages === "block") {

        addition = "prepend";
        removeSelector = ".message-row:nth-child(n+" + (messagesLimit + 1) + ")";

    } else {

        addition = "append";
        removeSelector = ".message-row:nth-last-child(n+" + (messagesLimit + 1) + ")";
    }

    ignoredUsers = fieldData.ignoredUsers.toLowerCase().replace(" ", "").split(",");
});


// ======================================================
// TRANSFORMAÇÃO DOS EMOTES
// ======================================================

function attachEmotes(message) {

    let text = html_encode(message.text);
    let data = message.emotes || [];

    if (typeof message.attachment !== "undefined") {

        if (typeof message.attachment.media !== "undefined") {

            if (typeof message.attachment.media.image !== "undefined") {
                text = `${message.text}<img src="${message.attachment.media.image.src}">`;
            }
        }
    }

    return text.replace(/([^\s]+)/gi, function (key) {

        let result = data.filter(emote => {
            return html_encode(emote.name) === key;
        });

        if (typeof result[0] !== "undefined") {

            // Verifica se o emote é um delimitador de efeito.
            const toggleEffect = EFFECT_DELIMITERS[result[0].name];

            if (toggleEffect) {
                return `<!--EFFECT_TOGGLE:${toggleEffect}-->`;
            }

            let url = result[0]['urls'][1];

            if (provider === "twitch") {

                return `<img class="emote" src="${url}"/>`;

            } else {

                if (typeof result[0].coords === "undefined") {
                    result[0].coords = {x: 0, y: 0};
                }

                let x = parseInt(result[0].coords.x);
                let y = parseInt(result[0].coords.y);

                let width = "{emoteSize}px";
                let height = "auto";

                if (provider === "mixer") {

                    if (result[0].coords.width) {
                        width = `${result[0].coords.width}px`;
                    }

                    if (result[0].coords.height) {
                        height = `${result[0].coords.height}px`;
                    }
                }

                return `<div class="emote" style="width: ${width}; height:${height}; display: inline-block; background-image: url(${url}); background-position: -${x}px -${y}px;"></div>`;
            }

        } else {

            return key;
        }
    });
}


// ======================================================
// HTML ENCODE
// ======================================================

function html_encode(e) {

    return e.replace(/[<>"^]/g, function (e) {
        return "&#" + e.charCodeAt(0) + ";";
    });
}


// ======================================================
// ADICIONAR MENSAGEM
// ======================================================

function addMessage(username, badges, message, isAction, uid, msgId) {

    totalMessages += 1;

    let actionClass = "";

    if (isAction) {
        actionClass = "action";
    }

    if (mergeMessages && previousSender === uid) {

        const lastMessage = document.querySelector('.main-container').lastElementChild;

        const messageElement = document.createElement('span');

        messageElement.innerHTML = '&nbsp;' + tokenizeText(message);

        messageElement.dataset.sender = uid;
        messageElement.dataset.msgid = msgId;

        lastMessage.querySelector('.user-message').appendChild(messageElement);

        return;
    }

    const element = $.parseHTML(`
    <div data-sender="${uid}" data-msgid="${msgId}" class="message-row {animationIn} animated" id="msg-${totalMessages}">
        <div class="user-box ${actionClass}">${badges}${username}</div>
        <div class="user-message ${actionClass}">${tokenizeText(message)}</div>
    </div>`);

    if (addition === "append") {

        if (hideAfter !== 999) {

            $(element).appendTo('.main-container').delay(hideAfter * 1000).queue(function () {

                $(this).removeClass(animationIn).addClass(animationOut).delay(1000).queue(function () {
                    $(this).remove();
                }).dequeue();

            });

        } else {

            $(element).appendTo('.main-container');
        }

    } else {

        if (hideAfter !== 999) {

            $(element).prependTo('.main-container').delay(hideAfter * 1000).queue(function () {

                $(this).removeClass(animationIn).addClass(animationOut).delay(1000).queue(function () {
                    $(this).remove();
                }).dequeue();

            });

        } else {

            $(element).prependTo('.main-container');
        }
    }

    if (totalMessages > messagesLimit) {
        removeRow();
    }
}


// ======================================================
// REMOVER MENSAGENS
// ======================================================

function removeRow() {

    if (!$(removeSelector).length) {
        return;
    }

    if (animationOut !== "none" || !$(removeSelector).hasClass(animationOut)) {

        if (hideAfter !== 999) {

            $(removeSelector).dequeue();

        } else {

            $(removeSelector).addClass(animationOut).delay(1000).queue(function () {
                $(this).remove().dequeue();
            });
        }

        return;
    }

    $(removeSelector).animate({
        height: 0,
        opacity: 0
    }, 'slow', function () {
        $(removeSelector).remove();
    });
}


// ======================================================
// TOKENIZAR TEXTO E APLICAR EFEITOS
// ======================================================

function tokenizeText(text) {

    // Inicializa todos os efeitos como desativados.
    let activeEffects = {};

    Object.values(EFFECT_DELIMITERS).forEach(effect => {
        activeEffects[effect] = false;
    });

    // Escapa caracteres especiais para usar os delimitadores em uma regex.
    const escapeRegExp = string => {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };

    // Ordena os delimitadores do maior para o menor.
    // Isso permite reconhecer combinações como #~ e #@.
    const delimiters = Object.keys(EFFECT_DELIMITERS)
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp);

    const delimiterPattern = delimiters.join("|");

    // Reconhece emotes, HTML, delimitadores e caracteres individuais.
    const tokenRegex = new RegExp(
        `<!--EFFECT_TOGGLE:[a-zA-Z0-9_-]+-->|<div\\b(?=[^>]*class=["'][^"']*\\bemote\\b[^"']*["'])[^>]*>[\\s\\S]*?<\\/div\\s*>|<img\\b[^>]*\\/?\\s*>|<[^>]+>|${delimiterPattern}|[\\s\\S]`,
        "g"
    );

    let result = "";
    let match;
    let index = 0;

    while ((match = tokenRegex.exec(text)) !== null) {

        const token = match[0];

        // Verifica se é um emote que alterna um efeito.
        const emoteToggle = token.match(/^<!--EFFECT_TOGGLE:([a-zA-Z0-9_-]+)-->$/);

        if (emoteToggle) {

            const effect = emoteToggle[1];

            if (Object.prototype.hasOwnProperty.call(activeEffects, effect)) {
                activeEffects[effect] = !activeEffects[effect];
            }

            continue;
        }

        // Verifica se é um delimitador de texto.
        if (Object.prototype.hasOwnProperty.call(EFFECT_DELIMITERS, token)) {

            const effect = EFFECT_DELIMITERS[token];

            activeEffects[effect] = !activeEffects[effect];

            continue;
        }

        // Mantém as tags HTML sem modificações.
        if (token.startsWith("<") && token.endsWith(">")) {

            result += token;
            continue;
        }

        // Identifica os efeitos atualmente ativos.
        const effects = Object.keys(activeEffects)
            .filter(effect => activeEffects[effect]);

        if (effects.length > 0) {

            result += createAnimatedSpan(token, effects, index);

        } else {

            result += token;
        }

        index++;
    }

    return result;
}

// ======================================================
// CRIAR SPAN ANIMADO
// ======================================================

function createAnimatedSpan(content, effects, index) {

    let classes = ["modified", ...effects].join(" ");

    return `<span class="${classes}" style="animation-delay: -${index * 0.05}s">${content}</span>`;
}


// ======================================================
// ADICIONAR CLASSES DE EFEITO
// ======================================================

function addModifierClass(element, modifier, children, i) {

    element.classList.add(modifier);

    // Faz a animação da onda seguir da esquerda para a direita.
    element.style.animationDelay = `-${(children.length - i - 1) * 0.05}s`;
}
