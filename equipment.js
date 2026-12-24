// Условие открывает доступ ВСЕЙ банде (независимо от ранга покупателя), если оно ссылается
// на персонажа/трейт, который должен быть в отряде — а не является ограничением по
// рангу/трейту самой покупающей модели ("Only ...", "Model has ... trait", "... cannot buy/purchase")
function isCharacterOrTraitGated(eq) {
  return (eq.conditions || []).some(cond => {
    const c = cond.trim();
    if (c.startsWith('Only ') || c.startsWith('Model has ') || /cannot (buy|purchase)/i.test(c)) return false;
    return true;
  });
}

// Может ли эта модель (по рангу/имени) вообще претендовать на покупку данного предмета —
// без учёта прочих условий (трейты, необходимые персонажи и т.п.), которые проверяются отдельно
function isEquipmentRankEligible(eq, crewModel) {
  if (eq.requiresUnknownName && crewModel.realname !== "Unknown") return false;
  if (eq.retired || (eq.targetIds && !eq.targetIds.includes(crewModel.id))) return false;
  // Явное ограничение по рангу текстом условия, например "Only Henchman/Free Agents"
  const rankRestriction = (eq.conditions || []).find(c => /^Only (Henchman|Free Agent)/i.test(c.trim()));
  if (rankRestriction) {
    const allowedRanks = rankRestriction.replace(/^Only /i, '').split('/').map(r => r.trim());
    // Сравниваем в обе стороны из-за разночтений в числе ("Free Agent" / "Free Agents")
    return allowedRanks.some(r => crewModel.rankUsed && r.includes(crewModel.rankUsed));
  }

  // Явно указанный список допустимых покупателей (по рангу или персонажу) главнее общего
  // правила "только Henchman" — даже если предмет также завязан на присутствие персонажа
  // в отряде (например, "Watch Tower" открыт присутствием Barbara Gordon, но купить его
  // может только модель по имени Batgirl)
  if (eq.targetModels && eq.targetModels.length) {
    return eq.targetModels.includes(crewModel.rankUsed) || eq.targetModels.some(tm => modelMatchesCharacter(crewModel, tm));
  }

  // Открыто присутствием персонажа/трейта в отряде — не завязано на ранг покупателя
  if (isCharacterOrTraitGated(eq)) return true;

  // По умолчанию — только Henchman
  return crewModel.rankUsed === "Henchman";
}

// Smuggler: "When this model is recruited, its crew can buy Magazines and Radio
// equipment at half of the usual $ cost."
function getEquipmentCost(eq) {
  const base = eq.fundingCost || 0;
  const hasSmuggler = crew.some(m => m.traits && m.traits.includes("Smuggler"));
  if (hasSmuggler && (eq.name === "Magazine" || eq.name === "Radio")) {
    return Math.round(base / 2);
  }
  return base;
}

// Выполнены ли условия предмета снаряжения для этой модели в текущем отряде
// (наличие персонажа/трейта в банде, трейты самой модели и т.п.). Общая для
// меню покупки и для перепроверки уже купленного (revalidateCrewEquipment)
function equipmentConditionsMet(eq, crewModel) {
  if (eq.name === 'Traditional Way') return !crew.some(hasFirearmOrBeam);
  if (currentFaction === 'League of Shadows' && (eq.name === 'Bow' || eq.name === 'Katana'))
    return getFactions(crewModel).includes(currentFaction) && hasTraditionalWay(crew);
  if (eq.name === "Batman Inc." && crewModel.traits.some(tr => /^Bat-Armor\b/i.test(tr))) return false;
  if (eq.name === "Batclaw" || eq.requiresBatclaw) {
    const hasClaw = crewModel.traits.some(tr => /^(Batclaw|Grapple Gun)\b/.test(tr));
    if (hasClaw !== !!eq.requiresBatclaw) return false;
  }
  if (eq.requiresThrowing && !crewModel.weapons?.some(w => w.traits?.includes("Throwing"))) return false;
  return (eq.conditions || []).every(cond => {
    const trimmed = cond.trim();

    // "X in crew" (без Alias:) — трейт в банде, например "Vampire Queen in crew"
    if (trimmed.endsWith(' in crew') && !trimmed.startsWith('Alias:')) {
      const traitName = trimmed.replace(' in crew', '').trim();
      return crew.some(m => m.traits && m.traits.some(tr => tr.includes(traitName)));
    }

    // "Alias: X" / "Alias: X in crew" — персонаж в банде
    if (trimmed.startsWith('Alias:')) {
      const charName = trimmed.replace('Alias:', '').replace(' in crew', '').trim();
      return crewHasCharacter(charName);
    }

    // "X is Boss" — персонаж X должен быть боссом отряда
    const isBossMatch = trimmed.match(/^(.+?)\s+is Boss$/i);
    if (isBossMatch) {
      return !!BMG_BOSS && modelMatchesCharacter(BMG_BOSS, isBossMatch[1]);
    }

    // "Model has X trait cannot purchase" — запрещающий трейт у покупателя
    const cannotHaveMatch = trimmed.match(/^Model has (.+?) trait cannot purchase$/i);
    if (cannotHaveMatch) {
      const forbiddenTrait = cannotHaveMatch[1];
      return !(crewModel.traits && crewModel.traits.some(tr => tr === forbiddenTrait));
    }

    // "Model has X trait" — требуемый трейт у покупателя
    const hasTraitMatch = trimmed.match(/^Model has (.+?) trait$/i);
    if (hasTraitMatch) {
      const requiredTrait = hasTraitMatch[1];
      return crewModel.traits && crewModel.traits.some(tr => tr === requiredTrait);
    }

    // "Nightmares cannot buy" / "Plants cannot purchase" и т.п.
    if (/cannot (buy|purchase)/i.test(trimmed)) {
      const forbiddenGroupMatch = trimmed.match(/(Nightmares|Plants|Animals|Bots)/i);
      if (forbiddenGroupMatch) {
        const map = { Nightmares: 'Nightmare', Plants: 'Plant', Animals: 'Animal', Bots: 'Bot' };
        const forbiddenTrait = map[forbiddenGroupMatch[1]] || forbiddenGroupMatch[1];
        return !(crewModel.traits && crewModel.traits.some(tr => tr.includes(forbiddenTrait)));
      }
      return true;
    }

    // "Only Arkham Asylum Dr." — трейт с точкой в названии
    if (trimmed.startsWith('Only Arkham Asylum Dr')) {
      return crewModel.traits && crewModel.traits.some(tr => tr.startsWith('Arkham Asylum Dr'));
    }

    // "Only Henchman/Free Agents" — ранг уже проверен в isEquipmentRankEligible выше
    if (trimmed.startsWith('Only Henchman') || trimmed.startsWith('Only Free Agent')) {
      return true;
    }

    // "Only Plants", "Only Animals", "Only Nightmares" — требуется трейт покупателя
    if (trimmed.startsWith('Only ')) {
      const requiredTrait = trimmed.replace('Only ', '').trim();
      const traitsList = requiredTrait.split('/').map(tr => tr.trim());
      const normalizedTraits = traitsList.map(tr => {
        if (tr === 'Nightmares') return 'Nightmare';
        if (tr === 'Plants') return 'Plant';
        if (tr === 'Animals') return 'Animal';
        if (tr === 'Bots') return 'Bot';
        return tr;
      });
      return crewModel.traits && normalizedTraits.some(tr => crewModel.traits.some(trait => trait.includes(tr) || trait.startsWith(tr)));
    }

    // Составное условие "X or Y" — достаточно одного из персонажей в отряде
    // (например, "The Riddler (Arkham Knight) or The Riddler's Mech (Arkham Knight)")
    if (/\s+or\s+/.test(trimmed)) {
      return trimmed.split(/\s+or\s+/).map(s => s.trim()).some(opt => crewHasCharacter(opt));
    }

    // Простое имя персонажа — модель с таким именем/настоящим именем должна быть в банде
    return crewHasCharacter(trimmed);
  });
}

function openEquipmentMenu(model, cardElement, uid) {

  // Находим КОНКРЕТНЫЙ экземпляр модели в банде (одна модель может быть
  // взята несколько раз по Horde/Minion — снаряжение у каждой копии своё)
  const crewModel = crewInstance(model.name, uid);
  if (!crewModel) return;

  // Модели с трейтом Animal не могут покупать оборудование
  if (crewModel.traits && crewModel.traits.some(t => t.includes("Animal"))) {
    showErrorToast(t("animal_no_equipment"));
    return;
  }

  // Модели с трейтом Fully Equipped не могут покупать оборудование
  if (crewModel.traits && crewModel.traits.some(t => t.includes("Fully Equipped"))) {
    showErrorToast(t("fully_equipped_no_equipment"));
    return;
  }

  // Dots Suit (Polka-Dot Man): "This model cannot buy any equipment." — тот
  // же запрет, что у Animal/Fully Equipped, просто под другим названием
  // трейта; раньше сюда не попадал, и модель могла покупать снаряжение
  // фракции как обычная.
  if (crewModel.traits && crewModel.traits.some(t => t.includes("Dots Suit"))) {
    showErrorToast(t("dots_suit_no_equipment"));
    return;
  }

  // Трейты, ограничивающие модель 1 единицей оборудования:
  // Limited Equipment, Mentoring ("This model can only purchase one piece of Equipment"),
  // Extremely mutated ("This model cannot buy more than one item of Equipment")
  const oneEquipmentTraits = ["Limited Equipment", "Mentoring", "Extremely mutated"];
  if (crewModel.traits && crewModel.traits.some(tr => oneEquipmentTraits.some(lim => tr.includes(lim)))) {
    const currentEquipmentCount = (crewModel.equipment || []).length;
    if (currentEquipmentCount >= 1) {
      showErrorToast(t("limited_equipment_max_reached"));
      return;
    }
  }

  const faction = currentFaction;
  const equipmentPool = equipmentPoolFor(faction); // каталог фракции + карты Arsenal

  // Leader не может покупать equipment, если во фракции нет ни одного подходящего предмета
  if (crewModel.rankUsed === "Leader") {
    const hasLeaderPermission = equipmentPool.some(eq => isEquipmentRankEligible(eq, crewModel));
    if (!hasLeaderPermission) {
      showErrorToast(t('leader_no_equipment'));
      return;
    }
  }

  const availableEq = equipmentPool.filter(eq => {
    // Проверка maxPerCrew (ограничение на количество предметов в отряде)
    const currentCount = crewEquipmentCounts[eq.name] || 0;
    if (currentCount >= (eq.maxPerCrew || Infinity)) return false;

    // Модель не может иметь одно и то же оборудование дважды
    if (crewModel.equipment && crewModel.equipment.some(e => e.name === eq.name)) {
      return false;
    }

    // Взаимоисключающие группы оборудования (например, "Iceberg Lounge": можно выбрать только 1 из группы)
    if (eq.group) {
      const groupItems = equipmentPool.filter(other => other.group === eq.group).map(other => other.name);
      const groupAlreadyTaken = crew.some(m => (m.equipment || []).some(e => groupItems.includes(e.name)));
      if (groupAlreadyTaken) return false;
    }

    // Карта, запрещающая модель в отряде (Bubastis: "You cannot include the Bubastis
    // model in your crew") — не предлагаем, если эта модель уже нанята
    if (eq.excludesModel && crew.some(m => m.name === eq.excludesModel)) return false;

    // Ранг/личность покупателя
    if (!isEquipmentRankEligible(eq, crewModel)) return false;

    // Остальные условия (наличие персонажа/трейта в банде, трейты самой модели и т.п.)
    const allConditionsMet = equipmentConditionsMet(eq, crewModel);
    if (!allConditionsMet) return false;

    // Проверка на дублирование трейтов от equipment (нельзя купить то, что уже даёт имеющийся трейт).
    // Прежний шаблон из-за якоря $ и альтернативы "\." всегда захватывал слово
    // rule/trait вместе с названием ("Lantern rule"), поэтому не срабатывал ни разу
    // на 143 предметах. Заодно разбираем перечисления: "Model gains A and B rules."
    if (eq.effects && eq.effects.length) {
      for (const effect of eq.effects) {
        const gainsMatch = effect.match(/Model gains (?:the )?(.+?)(?:\s+(?:rule|trait)s?)?\.?$/i);
        if (gainsMatch) {
          const gained = gainsMatch[1].split(/\s*(?:,|\band\b)\s*/i).map(s => s.trim()).filter(Boolean);
          if (crewModel.traits && gained.some(g => crewModel.traits.some(tr => getCleanName(tr) === g))) {
            return false;
          }
        }
      }
    }

    return true;
  });

  // Создаём модальное окно
  const overlay = document.createElement("div");
  overlay.className = "equipment-modal";

  // Считаем доступный бюджет
  const usedFunding = getCrewUsedFunding();
  const availableFunding = bmgFundingLimit() - usedFunding;

  const equipmentTitle = t('equipment_for');

  overlay.innerHTML = `
    <div class="equipment-modal-content">
      <div class="equipment-modal-header">
        <span>${equipmentTitle} <strong>${model.name}</strong></span>
        <button type="button" class="equipment-modal-close" onclick="this.closest('.equipment-modal').remove()" aria-label="${t('close_modal')}">×</button>
      </div>
      <div class="equipment-modal-funding">
        <span class="avail">${t('equipment_available')}: $${availableFunding}</span>
        <span class="total">(${t('equipment_of_total')} $${bmgFundingLimit()})</span>
      </div>
      <div class="equipment-modal-list">
        ${availableEq.length ? availableEq.map(eq => {
          const cost = getEquipmentCost(eq);
          const isDiscounted = cost !== (eq.fundingCost || 0);
          const canAfford = availableFunding >= cost;
          const insufficientFundsText = t('equipment_insufficient_short');
          const isSpecial = isCharacterOrTraitGated(eq);
          const specialBadge = isSpecial ? '<span class="equipment-item-special">⭐ SPECIAL</span>' : '';

          const reqCond = isSpecial ? (eq.conditions || []).find(c => isCharacterOrTraitGated({ conditions: [c] })) : null;
          const reqText = reqCond
            ? `<span class="equipment-item-req">${t('equipment_requires')} ${reqCond.replace('Alias: ', '').replace(' in crew', '')}</span>`
            : '';
          const priceText = isDiscounted ? `<s style="opacity:.6;">$${eq.fundingCost || 0}</s> $${cost}` : `$${cost}`;

          return `
          <button class="equipment-item-btn" data-eq-name="${eq.name}" ${!canAfford ? 'disabled' : ''}>
            <span class="equipment-item-name">${eq.name}</span>
            <span class="equipment-item-price"> (${priceText}${eq.repCost ? ` +${eq.repCost} Rep` : ''})</span>${specialBadge}
            <small class="equipment-item-effects">${replaceIcons(eq.effects.join(" • "))}</small>
            ${!canAfford ? `<span class="equipment-item-warning">${insufficientFundsText}</span>` : ''}
            ${reqText}
          </button>
        `}).join("") : `<p class="equipment-modal-empty">${t("no_available_equipment")}</p>`}
      </div>
    </div>
  `;

  overlay.querySelectorAll(".equipment-item-btn").forEach(btn => {
    btn.onclick = () => {
      if (btn.disabled) return;

      const eqName = btn.dataset.eqName;
      const eq = availableEq.find(e => e.name === eqName);
      if (!eq) return;

      // Проверка бюджета (с учётом скидки Smuggler на Magazine/Radio)
      const cost = getEquipmentCost(eq);
      const usedFunding = getCrewUsedFunding();
      const availableFunding = bmgFundingLimit() - usedFunding;
      if (availableFunding < cost) {
        showErrorToast(t("equipment_insufficient_funds"));
        return;
      }

      // Некоторые предметы добавляют ещё и Rep.
      // Проверялся только бюджет, поэтому отряд молча уезжал за лимит репутации.
      if ((eq.repCost || 0) && getCrewTotalRep() + eq.repCost > BMG_REP_LIMIT) {
        showErrorToast(t("equipment_exceeds_rep"));
        return;
      }

      // Добавляем equipment к модели (с фактически уплаченной стоимостью).
      // Всегда копия: иначе несколько моделей ссылались бы на один объект каталога.
      if (!crewModel.equipment) crewModel.equipment = [];
      crewModel.equipment.push({ ...eq, fundingCost: cost });

      // Обновляем счётчики и интерфейс
      updateCrewEquipmentCounts();
      modifiers = calculateModifiers();
      updateCrewBar();
      renderMiniCardsBuilder();
      if (currentMode === 'rosterView') renderRosterPreview();
      refreshBuilderCardPanel(model.name);

      // Закрываем и открываем заново для обновления списка
      overlay.remove();
      openEquipmentMenu(model, cardElement, crewModel.uniqueId);
    };
  });

  overlay.onclick = e => e.target === overlay && overlay.remove();
  document.body.appendChild(overlay);
}
