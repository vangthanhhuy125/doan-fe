export interface PositionBelongGroup {
  groupId: string;
  groupName: string;
  groupOrder: number;
  orderInGroup: number;
}

export interface PositionItem {
  id: string;
  name: string;
  order: number;
  groups?: PositionBelongGroup[];
}

export interface PositionGroupMember {
  positionId: string;
  positionName: string;
  order: number;
}

export interface PositionGroupItem {
  id: string;
  name: string;
  order: number;
  items: PositionGroupMember[];
}