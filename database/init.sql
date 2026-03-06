-- =============================================
-- Seer RPG 数据库初始化脚本
-- =============================================

CREATE DATABASE IF NOT EXISTS seer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE seer;

-- 用户表
CREATE TABLE IF NOT EXISTS `user_info` (
  `id` INT(16) UNSIGNED ZEROFILL NOT NULL AUTO_INCREMENT COMMENT '用户id',
  `username` VARCHAR(255) NULL COMMENT '用户名',
  `password` VARCHAR(255) NULL COMMENT '用户登录密码',
  `phone` VARCHAR(255) NULL COMMENT '手机号',
  `email` VARCHAR(255) NULL COMMENT '邮箱',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户信息表';

-- 消耗品表
CREATE TABLE IF NOT EXISTS `consumable_info` (
  `id` INT(16) UNSIGNED ZEROFILL NOT NULL AUTO_INCREMENT COMMENT '道具id',
  `item_name` VARCHAR(255) NULL COMMENT '道具名称',
  `item_quality` INT(16) NULL COMMENT '道具品质 1普通 2优质 3稀有 4史诗',
  `item_type` INT(16) NULL COMMENT '道具类型 1血瓶 2蓝瓶 3增益 4材料 5任务',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消耗品信息表';

-- 装备表
CREATE TABLE IF NOT EXISTS `equirement_info` (
  `id` INT(16) UNSIGNED ZEROFILL NOT NULL AUTO_INCREMENT COMMENT '装备id',
  `equirement_name` VARCHAR(255) NULL COMMENT '装备名称',
  `equirement_quality` INT(16) NULL COMMENT '装备品质 1普通 2优质 3稀有 4史诗 5传说',
  `equirement_type` INT(16) NULL COMMENT '装备类型 1武器 2防具 3头盔 4靴子 5戒指 6项链',
  `equirement_value` INT(255) NULL COMMENT '装备数值',
  `equirement_durability` INT(255) NULL COMMENT '装备耐久度',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='装备信息表';

-- =============================================
-- 初始测试数据
-- =============================================

INSERT INTO `consumable_info` (item_name, item_quality, item_type) VALUES
  ('初级血瓶', 1, 1),
  ('中级血瓶', 2, 1),
  ('高级血瓶', 3, 1),
  ('初级蓝瓶', 1, 2),
  ('中级蓝瓶', 2, 2),
  ('力量药水', 2, 3),
  ('铁矿石', 1, 4),
  ('传送卷轴', 1, 5);

INSERT INTO `equirement_info` (equirement_name, equirement_quality, equirement_type, equirement_value, equirement_durability) VALUES
  ('铁剑', 1, 1, 15, 100),
  ('钢剑', 2, 1, 30, 120),
  ('精灵弓', 3, 1, 55, 100),
  ('破晓之剑', 5, 1, 120, 200),
  ('皮革护甲', 1, 2, 10, 100),
  ('铁甲', 2, 2, 25, 150),
  ('铁盔', 1, 3, 8, 100),
  ('疾风靴', 2, 4, 5, 100),
  ('力量戒指', 2, 5, 10, 999),
  ('龙骨项链', 4, 6, 30, 999);

-- 玩家存档表
CREATE TABLE IF NOT EXISTS `player_state` (
  `user_id`        INT(16) UNSIGNED ZEROFILL NOT NULL COMMENT '用户id（外键）',
  `pos_x`          FLOAT            NOT NULL DEFAULT 1280 COMMENT '世界坐标x',
  `pos_y`          FLOAT            NOT NULL DEFAULT 1024 COMMENT '世界坐标y',
  `hp`             INT(16)          NOT NULL DEFAULT 100  COMMENT '当前血量',
  `max_hp`         INT(16)          NOT NULL DEFAULT 100  COMMENT '最大血量',
  `mp`             INT(16)          NOT NULL DEFAULT 50   COMMENT '当前蓝量',
  `max_mp`         INT(16)          NOT NULL DEFAULT 50   COMMENT '最大蓝量',
  `level`          INT(16)          NOT NULL DEFAULT 1    COMMENT '等级',
  `exp`            INT(16)          NOT NULL DEFAULT 0    COMMENT '经验值',
  `inventory_json` TEXT                      DEFAULT NULL  COMMENT '背包 JSON',
  `equipment_json` TEXT                      DEFAULT NULL  COMMENT '装备 JSON',
  `updated_at`     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='玩家存档表';
